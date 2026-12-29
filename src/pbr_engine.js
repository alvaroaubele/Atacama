export function startPbrViewer(PAYLOAD, satUrl, demAoUrl) {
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

  function latLonToUV(lat, lon) {
    return [
      (lon - BBOX.lon_min) / (BBOX.lon_max - BBOX.lon_min),
      (BBOX.lat_max - lat) / (BBOX.lat_max - BBOX.lat_min)
    ];
  }
  function sampleElevM(u, v) {
    const fc = Math.max(0, Math.min(N - 1.001, u * (N - 1)));
    const fr = Math.max(0, Math.min(N - 1.001, v * (N - 1)));
    const c0 = Math.floor(fc), r0 = Math.floor(fr);
    const tx = fc - c0, ty = fr - r0;
    const h00 = DEM[r0 * N + c0], h10 = DEM[r0 * N + c0 + 1];
    const h01 = DEM[(r0 + 1) * N + c0], h11 = DEM[(r0 + 1) * N + c0 + 1];
    return (h00 * (1 - tx) + h10 * tx) * (1 - ty) + (h01 * (1 - tx) + h11 * tx) * ty;
  }
  function elevToWorldY(elevM, exag) {
    return ((elevM - DEM_MIN) / 1000.0) * exag;
  }
  function latLonToWorld(lat, lon, exag, yOffsetKm = 0) {
    const [u, v] = latLonToUV(lat, lon);
    return [
      (u - 0.5) * W_KM,
      elevToWorldY(sampleElevM(u, v), exag) + yOffsetKm,
      (v - 0.5) * D_KM
    ];
  }

  // =========================================================================
  // 1. Minimal High-Precision 4x4 Matrix Math + Inversion (for Sky Ray Shader)
  // =========================================================================
  const M4 = {
    identity: () => new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]),
    mul(a, b) {
      const o = new Float32Array(16);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 4; j++) {
          o[j*4+i] = a[i]*b[j*4] + a[4+i]*b[j*4+1] + a[8+i]*b[j*4+2] + a[12+i]*b[j*4+3];
        }
      }
      return o;
    },
    perspective(fovRad, aspect, near, far) {
      const f = 1.0 / Math.tan(fovRad / 2), nf = 1 / (near - far);
      return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,2*far*near*nf,0]);
    },
    lookAt(eye, ctr, up) {
      let zx = eye[0]-ctr[0], zy = eye[1]-ctr[1], zz = eye[2]-ctr[2];
      let l = Math.hypot(zx, zy, zz) || 1; zx/=l; zy/=l; zz/=l;
      let xx = up[1]*zz - up[2]*zy, xy = up[2]*zx - up[0]*zz, xz = up[0]*zy - up[1]*zx;
      l = Math.hypot(xx, xy, xz) || 1; xx/=l; xy/=l; xz/=l;
      let yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
        -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
        -(zx*eye[0]+zy*eye[1]+zz*eye[2]),
        1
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
        cy*cz*sx, szr*sx, -syr*cz*sx, 0,
        -cy*szr*sy, cz*sy, syr*szr*sy, 0,
        syr*sz, 0, cy*sz, 0,
        tx, ty, tz, 1
      ]);
    },
    trsXYZ(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
      const cx=Math.cos(rx), sxr=Math.sin(rx);
      const cy=Math.cos(ry), syr=Math.sin(ry);
      const cz=Math.cos(rz), szr=Math.sin(rz);
      // Ry * Rx * Rz * S
      const m00 = (cy*cz + syr*sxr*szr)*sx, m01 = (cx*szr)*sx, m02 = (-syr*cz + cy*sxr*szr)*sx;
      const m10 = (-cy*szr + syr*sxr*cz)*sy, m11 = (cx*cz)*sy, m12 = (syr*szr + cy*sxr*cz)*sy;
      const m20 = (syr*cx)*sz, m21 = (-sxr)*sz, m22 = (cy*cx)*sz;
      return new Float32Array([m00,m01,m02,0, m10,m11,m12,0, m20,m21,m22,0, tx,ty,tz,1]);
    }
  };

  // =========================================================================
  // 2. WebGL2 Context & Physically-Based Shader Suite
  // =========================================================================
  const canvas = document.getElementById("glCanvas");
  const gl = canvas.getContext("webgl2", { antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  if (!gl) {
    document.getElementById("loadingBadge").innerHTML = "<div class='p-4 text-sm font-bold text-rose-400'>WebGL2 is required for the HD PBR Digital Twin.</div>";
    throw new Error("WebGL2 unavailable");
  }
  const anisoExt = gl.getExtension("EXT_texture_filter_anisotropic") || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  const maxAniso = anisoExt ? Math.min(16, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;

  function compileShader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(src);
      throw new Error("Shader compile error: " + gl.getShaderInfoLog(s));
    }
    return s;
  }
  function createProgram(vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compileShader(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error("Program link error: " + gl.getProgramInfoLog(p));
    }
    return p;
  }

  // Shared GLSL atmospheric & ACES filmic tone-mapping block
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
      // Rich coastal Maule zenith-to-horizon Rayleigh gradient visible even at 35-45 deg camera pitch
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

      // Two-stage vertical sky transition so azure sky appears immediately above horizon
      vec3 sky = mix(midCol, zenithCol, smoothstep(0.06, 0.42, y));
      float horizFactor = pow(1.0 - y, 6.2);
      sky = mix(sky, horizCol, horizFactor);

      // Tight golden/coastal scattering glow right on the horizon line
      float band = exp(-abs(d.y) * 20.0);
      vec3 bandTint = mix(vec3(1.18, 0.58, 0.26), vec3(0.76, 0.88, 0.98), dayT);
      sky = mix(sky, bandTint, band * 0.45);

      // Mie solar forward scattering halo + warm glow
      float mu = max(dot(d, normalize(sunDir)), 0.0);
      float mieHalo = pow(mu, 11.0) * mix(0.82, 0.25, dayT);
      float mieCore = pow(mu, 110.0) * 1.35;
      vec3 sunTint = mix(vec3(1.55, 0.78, 0.36), vec3(1.25, 1.18, 1.05), dayT);
      sky += sunTint * (mieHalo + mieCore);

      // High Pacific marine stratus wisps catching warm sunlight
      if (d.y > 0.03) {
        vec2 cUV = d.xz / (d.y + 0.14) * 1.45;
        float w1 = sin(cUV.x * 2.2 + cUV.y * 1.4) * cos(cUV.y * 2.8 - cUV.x * 1.1);
        float w2 = sin(cUV.x * 5.4 - cUV.y * 3.9) * 0.45;
        float cloud = smoothstep(0.28, 0.86, 0.5 + 0.36 * w1 + 0.24 * w2) * smoothstep(0.03, 0.18, d.y) * (1.0 - smoothstep(0.45, 0.88, d.y));
        vec3 cloudCol = mix(vec3(1.10, 0.70, 0.48), vec3(0.96, 0.98, 1.0), dayT);
        sky = mix(sky, cloudCol, cloud * 0.28);
      }

      // Ground hemisphere below horizon: rich deep Pacific slate floor
      if (d.y < 0.0) {
        vec3 floorCol = mix(vec3(0.09, 0.12, 0.18), vec3(0.14, 0.20, 0.28), dayT);
        sky = mix(horizCol * 0.62, floorCol, smoothstep(0.0, -0.18, d.y));
      }
      return sky;
    }
  `;

  // 2A. Fullscreen Physical Sky Dome Program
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
      // Crisp sun disc only in sky pass
      float mu = dot(rayDir, normalize(uSunDir));
      float disc = smoothstep(0.99935, 0.99975, mu) * smoothstep(-0.02, 0.04, rayDir.y);
      sky += vec3(3.5, 2.8, 2.1) * disc;
      fragColor = vec4(toSRGB(acesFilm(sky)), 1.0);
    }
  `);

  // 2B. Hyperrealistic PBR Terrain Program (2048px Sat + Micro-Normal + HBAO + Valley Mist + ACES)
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
      vUV = aUV;
      vNorm = aNorm;
      vPos = aPos;
      vAO = aAO;
      vElev01 = aElev01;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform sampler2D uTex;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform float uSunElev01;
    uniform float uIsPhotoMode;
    uniform float uTime;
    in vec2 vUV;
    in vec3 vNorm;
    in vec3 vPos;
    in float vAO;
    in float vElev01;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}

    // Fast procedural hash noise for micro-relief & foliage canopy grain
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }
    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    void main() {
      vec3 srgbTex = texture(uTex, vUV).rgb;
      vec3 albedo = pow(max(srgbTex, 0.001), vec3(2.2));

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uCamPos - vPos);
      vec3 L = normalize(uSunDir);
      float camDist = length(uCamPos - vPos);

      // Multi-scale procedural micro-normal perturbation (fades gracefully at far distance)
      float detailFade = 1.0 - smoothstep(2.5, 11.0, camDist);
      vec2 wp = vPos.xz;
      float n1 = vnoise(wp * 42.0);
      float n2 = vnoise(wp * 135.0);
      float nx = (vnoise(wp * 42.0 + vec2(0.18, 0.0)) - n1) * 0.55 + (vnoise(wp * 135.0 + vec2(0.12, 0.0)) - n2) * 0.35;
      float nz = (vnoise(wp * 42.0 + vec2(0.0, 0.18)) - n1) * 0.55 + (vnoise(wp * 135.0 + vec2(0.0, 0.12)) - n2) * 0.35;
      float microAmp = mix(0.28, 0.55, uIsPhotoMode) * detailFade;
      N = normalize(N + vec3(nx * microAmp, 0.0, nz * microAmp));

      // Subtle micro-albedo variation (breaks up pixel interpolation when very close)
      float microGrain = (n2 - 0.5) * 0.10 * detailFade * uIsPhotoMode;
      albedo *= (1.0 + microGrain);

      // Sun & sky hemisphere PBR lighting in linear HDR space
      vec3 sunCol = mix(vec3(2.15, 1.32, 0.78), vec3(1.85, 1.78, 1.66), smoothstep(0.08, 0.58, uSunElev01));
      vec3 skyAmb = mix(vec3(0.24, 0.32, 0.48), vec3(0.34, 0.48, 0.68), smoothstep(0.08, 0.58, uSunElev01));
      vec3 gndBounce = mix(vec3(0.18, 0.14, 0.10), vec3(0.16, 0.18, 0.14), smoothstep(0.08, 0.58, uSunElev01));

      float NdotL = max(dot(N, L), 0.0);
      // Soft directional self-shadowing boost from baked Horizon AO on grazing slopes
      float shadowOcc = mix(vAO, pow(vAO, 1.45), 1.0 - NdotL);
      vec3 direct = sunCol * NdotL * mix(0.45, 1.0, vAO);
      vec3 ambient = mix(gndBounce, skyAmb, 0.5 + 0.5 * N.y) * shadowOcc * 0.92;

      // Subtle GGX-like specular on exposed soil/rock & damp ravine channels
      vec3 H = normalize(L + V);
      float NdotH = max(dot(N, H), 0.0);
      float slopeFactor = clamp(1.0 - N.y, 0.0, 1.0);
      float isBrightSoil = smoothstep(0.14, 0.42, albedo.r) * (1.0 - smoothstep(0.02, 0.12, albedo.g - albedo.r));
      float specStr = (0.04 + 0.10 * isBrightSoil + 0.05 * slopeFactor) * uIsPhotoMode;
      vec3 specular = sunCol * pow(NdotH, 28.0) * specStr * NdotL * vAO;

      // Subtle coastal rim scatter on ridges looking toward the sun
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.0);
      vec3 rim = skyAmb * fresnel * 0.22 * vAO;

      vec3 col = albedo * (ambient + direct) + specular + rim;

      // Height-aware valley coastal mist + exponential aerial perspective synchronized with Sky Dome
      vec3 viewDir = normalize(vPos - uCamPos);
      vec3 fogCol = evalSkyColor(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z), uSunDir, uSunElev01);
      float distFog = 1.0 - exp(-max(camDist - 3.8, 0.0) * 0.042);
      float valleyMist = smoothstep(0.28, 0.0, vElev01) * (1.0 - exp(-camDist * 0.09)) * mix(0.30, 0.14, smoothstep(0.1, 0.6, uSunElev01));
      float totalFog = clamp(distFog * 0.68 + valleyMist, 0.0, 0.72);
      col = mix(col, fogCol, totalFog);

      fragColor = vec4(toSRGB(acesFilm(col)), 1.0);
    }
  `);

  // 2C. Geological Cross-Section Pedestal Skirt Shader (Batolito Costero Strata)
  const progSkirt = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in float aDepth; // 0 at terrain rim, 1 at pedestal bottom
    uniform mat4 uMVP;
    out vec3 vPos;
    out vec3 vNorm;
    out float vDepth;
    void main() {
      vPos = aPos;
      vNorm = aNorm;
      vDepth = aDepth;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform float uSunElev01;
    in vec3 vPos;
    in vec3 vNorm;
    in float vDepth;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      // Geological strata: topsoil -> weathered ochre maicillo -> fractured coastal batholith granite
      float wave = 0.03 * sin(vPos.x * 2.4 + vPos.z * 1.9) + 0.015 * sin(vPos.x * 7.1 - vPos.z * 5.3);
      float d = clamp(vDepth + wave, 0.0, 1.0);
      vec3 topSoil = vec3(0.09, 0.07, 0.045);
      vec3 maicillo = vec3(0.28, 0.19, 0.11);
      vec3 granite = vec3(0.11, 0.125, 0.15);
      vec3 deepBed = vec3(0.055, 0.065, 0.085);

      vec3 rock = mix(topSoil, maicillo, smoothstep(0.0, 0.08, d));
      rock = mix(rock, granite, smoothstep(0.12, 0.34, d));
      rock = mix(rock, deepBed, smoothstep(0.58, 1.0, d));

      // Subtle strata banding
      float strata = 0.92 + 0.08 * sin(vPos.y * 55.0 + vPos.x * 3.0);
      rock *= strata;

      vec3 N = normalize(vNorm);
      vec3 L = normalize(uSunDir);
      float NdotL = max(dot(N, L), 0.0);
      vec3 sunCol = mix(vec3(1.6, 1.0, 0.65), vec3(1.4, 1.35, 1.28), smoothstep(0.08, 0.58, uSunElev01));
      vec3 col = rock * (vec3(0.28, 0.34, 0.44) * (1.0 - 0.45 * vDepth) + sunCol * NdotL * 0.72);
      fragColor = vec4(toSRGB(acesFilm(col)), 1.0);
    }
  `);

  // 2D. Physically-Based 3D Asset Shader (Turbines, Steel Pylons, Casco, Bosque Maulino, Beacons)
  const progPBR = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    out vec3 vNorm;
    out vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNorm = normalize(mat3(uModel) * aNorm);
      gl_Position = uMVP * wp;
    }
  `, `#version 300 es
    precision highp float;
    uniform vec4 uColor;       // sRGB base albedo + alpha
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform float uSunElev01;
    uniform float uRoughness;  // 0.15 glossy metal .. 0.9 matte foliage/plaster
    uniform float uMetallic;   // 0.0 dielectric .. 0.85 steel
    uniform float uEmissive;   // 0.0 lit .. 1.0 glowing beacon
    in vec3 vNorm;
    in vec3 vWorldPos;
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
      float fresnel = pow(1.0 - NdotV, 4.0);
      vec3 F0 = mix(vec3(0.04), base, uMetallic);
      vec3 F = F0 + (1.0 - F0) * fresnel;

      vec3 diff = base * (1.0 - uMetallic * 0.7) * (mix(gndBounce, skyAmb, 0.5 + 0.5 * N.y) + sunCol * NdotL);
      vec3 spec = sunCol * pow(NdotH, shininess) * F * (0.45 + 1.4 * (1.0 - uRoughness)) * (0.25 + 0.75 * NdotL);
      vec3 envRefl = evalSkyColor(reflect(-V, N), uSunDir, uSunElev01) * F * (1.0 - uRoughness) * 0.55;

      vec3 lit = diff + spec + envRefl;
      vec3 col = mix(lit, base * 2.2, uEmissive);

      // Subtle aerial perspective matching terrain
      float camDist = length(uCamPos - vWorldPos);
      vec3 viewDir = normalize(vWorldPos - uCamPos);
      vec3 fogCol = evalSkyColor(vec3(viewDir.x, max(viewDir.y, 0.015), viewDir.z), uSunDir, uSunElev01);
      float distFog = (1.0 - exp(-max(camDist - 4.2, 0.0) * 0.038)) * 0.55;
      col = mix(col, fogCol, distFog * (1.0 - uEmissive * 0.6));

      fragColor = vec4(toSRGB(acesFilm(col)), uColor.a);
    }
  `);

  // 2E. Translucent Fresnel Energy Curtain Shader (Estate Boundaries, 330m 66kV Setback, Fault Planes)
  const progRibbon = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in float aV; // 0 bottom -> 1 top
    uniform mat4 uMVP;
    out float vH;
    out vec3 vWorldPos;
    void main() {
      vH = aV;
      vWorldPos = aPos;
      gl_Position = uMVP * vec4(aPos, 1.0);
    }
  `, `#version 300 es
    precision highp float;
    uniform vec4 uColor;
    uniform float uTime;
    uniform float uStripe; // >0 for animated warning scanlines on 330m 66kV setback
    in float vH;
    in vec3 vWorldPos;
    out vec4 fragColor;
    void main() {
      // Crisp bright base anchor line + smooth vertical atmospheric fade + delicate top rim
      float baseGlow = smoothstep(0.22, 0.0, vH) * 0.55;
      float topRim = smoothstep(0.88, 1.0, vH) * 0.55;
      float body = (1.0 - vH * 0.72);
      float scan = 1.0;
      if (uStripe > 0.5) {
        scan = 0.72 + 0.28 * sin((vWorldPos.x + vWorldPos.z) * 28.0 - uTime * 2.2);
      }
      float alpha = clamp(uColor.a * (body + baseGlow + topRim) * scan, 0.0, 0.92);
      vec3 rgb = uColor.rgb * (1.0 + baseGlow * 0.65 + topRim * 0.8);
      fragColor = vec4(rgb, alpha);
    }
  `);

  // 2F. Animated Specular Water Shader (POND-01 Reservoir)
  const progWater = createProgram(`#version 300 es
    layout(location = 0) in vec3 aPos;
    uniform mat4 uMVP;
    uniform mat4 uModel;
    out vec3 vWorldPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = uMVP * wp;
    }
  `, `#version 300 es
    precision highp float;
    uniform vec3 uSunDir;
    uniform vec3 uCamPos;
    uniform float uSunElev01;
    uniform float uTime;
    in vec3 vWorldPos;
    out vec4 fragColor;
    ${GLSL_ATMO_COMMON}
    void main() {
      vec2 p = vWorldPos.xz * 85.0;
      float wx = cos(p.x * 1.4 + uTime * 2.1) * 0.06 + cos(p.y * 2.2 - uTime * 1.7) * 0.04;
      float wz = sin(p.y * 1.6 + uTime * 1.9) * 0.06 + sin((p.x + p.y) * 2.1 + uTime * 2.4) * 0.04;
      vec3 N = normalize(vec3(wx, 1.0, wz));
      vec3 V = normalize(uCamPos - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 R = reflect(-V, N);
      vec3 H = normalize(L + V);

      float fresnel = 0.14 + 0.86 * pow(1.0 - max(dot(N, V), 0.0), 4.0);
      vec3 deepWater = vec3(0.02, 0.12, 0.18);
      vec3 skyRefl = evalSkyColor(R, uSunDir, uSunElev01);
      vec3 sunCol = mix(vec3(2.8, 1.6, 0.85), vec3(2.4, 2.3, 2.1), smoothstep(0.08, 0.58, uSunElev01));
      vec3 glint = sunCol * pow(max(dot(N, H), 0.0), 160.0) * 2.2;
      vec3 col = mix(deepWater, skyRefl, fresnel) + glint;
      fragColor = vec4(toSRGB(acesFilm(col)), 0.94);
    }
  `);

  // =========================================================================
  // 3. Procedural High-Detail 3D Geometry Builders (Zero Blocky Cubes!)
  // =========================================================================
  class GeomBuilder {
    constructor() { this.pos = []; this.norm = []; }
    addTri(a, b, c, na, nb, nc) {
      if (!na) {
        const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
        const vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
        let nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
        const l=Math.hypot(nx,ny,nz)||1;
        na=nb=nc=[nx/l,ny/l,nz/l];
      }
      this.pos.push(...a, ...b, ...c);
      this.norm.push(...na, ...nb, ...nc);
    }
    addQuad(a, b, c, d, na, nb, nc, nd) {
      this.addTri(a, b, c, na, nb, nc);
      this.addTri(a, c, d, na, nc, nd);
    }
    addBox(cx, cy, cz, sx, sy, sz) {
      const x0=cx-sx/2, x1=cx+sx/2, y0=cy, y1=cy+sy, z0=cz-sz/2, z1=cz+sz/2;
      this.addQuad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);
      this.addQuad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
      this.addQuad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
      this.addQuad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);
      this.addQuad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);
      this.addQuad([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);
    }
    addGableRoof(cx, yBase, cz, sx, sy, sz, ridgeAlongX = true) {
      const x0=cx-sx/2, x1=cx+sx/2, z0=cz-sz/2, z1=cz+sz/2, yTop=yBase+sy;
      if (ridgeAlongX) {
        const pL0=[x0,yBase,z1], pR0=[x1,yBase,z1], pL1=[x0,yBase,z0], pR1=[x1,yBase,z0];
        const rL=[x0,yTop,cz], rR=[x1,yTop,cz];
        this.addQuad(pL0, pR0, rR, rL);
        this.addQuad(pR1, pL1, rL, rR);
        this.addTri(pL1, pL0, rL);
        this.addTri(pR0, pR1, rR);
      } else {
        const pF0=[x0,yBase,z1], pF1=[x1,yBase,z1], pB0=[x0,yBase,z0], pB1=[x1,yBase,z0];
        const rF=[cx,yTop,z1], rB=[cx,yTop,z0];
        this.addQuad(pB0, pF0, rF, rB);
        this.addQuad(pF1, pB1, rB, rF);
        this.addTri(pF0, pF1, rF);
        this.addTri(pB1, pB0, rB);
      }
    }
    addCylinder(cx, y0, cz, r0, r1, h, segs = 16, capTop = true, capBot = true) {
      const y1 = y0 + h;
      const slope = (r0 - r1) / Math.max(h, 1e-5);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0=Math.cos(a0), s0=Math.sin(a0), c1=Math.cos(a1), s1=Math.sin(a1);
        const p00=[cx+c0*r0, y0, cz+s0*r0], p10=[cx+c1*r0, y0, cz+s1*r0];
        const p01=[cx+c0*r1, y1, cz+s0*r1], p11=[cx+c1*r1, y1, cz+s1*r1];
        const n0=[c0, slope, s0], n1=[c1, slope, s1];
        const l0=Math.hypot(...n0)||1, l1=Math.hypot(...n1)||1;
        const nn0=[n0[0]/l0,n0[1]/l0,n0[2]/l0], nn1=[n1[0]/l1,n1[1]/l1,n1[2]/l1];
        this.addQuad(p00, p10, p11, p01, nn0, nn1, nn1, nn0);
        if (capTop && r1 > 1e-5) this.addTri([cx,y1,cz], p01, p11, [0,1,0],[0,1,0],[0,1,0]);
        if (capBot && r0 > 1e-5) this.addTri([cx,y0,cz], p10, p00, [0,-1,0],[0,-1,0],[0,-1,0]);
      }
    }
    addStrut(a, b, radius = 0.0035) {
      // 4-sided steel beam strut from point a to point b
      const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2];
      const len=Math.hypot(dx,dy,dz);
      if (len < 1e-6) return;
      const dir=[dx/len, dy/len, dz/len];
      const ref = Math.abs(dir[1]) < 0.9 ? [0,1,0] : [1,0,0];
      let ux=dir[1]*ref[2]-dir[2]*ref[1], uy=dir[2]*ref[0]-dir[0]*ref[2], uz=dir[0]*ref[1]-dir[1]*ref[0];
      let l=Math.hypot(ux,uy,uz)||1; ux/=l; uy/=l; uz/=l;
      const vx=dir[1]*uz-dir[2]*uy, vy=dir[2]*ux-dir[0]*uz, vz=dir[0]*uy-dir[1]*ux;
      const ringA = [], ringB = [];
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const ox = (Math.cos(ang)*ux + Math.sin(ang)*vx) * radius;
        const oy = (Math.cos(ang)*uy + Math.sin(ang)*vy) * radius;
        const oz = (Math.cos(ang)*uz + Math.sin(ang)*vz) * radius;
        ringA.push([a[0]+ox, a[1]+oy, a[2]+oz]);
        ringB.push([b[0]+ox, b[1]+oy, b[2]+oz]);
      }
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        this.addQuad(ringA[i], ringA[j], ringB[j], ringB[i]);
      }
    }
    addOrganicCanopy(cx, cy, cz, rx, ry, rz, rings = 7, segs = 12, seed = 1.0) {
      const pts = [];
      for (let r = 0; r <= rings; r++) {
        const phi = (r / rings) * Math.PI;
        const row = [];
        for (let s = 0; s <= segs; s++) {
          const th = (s / segs) * Math.PI * 2;
          const bump = 1.0 + 0.14 * Math.sin(th * 3.0 + seed) * Math.sin(phi * 2.0) + 0.08 * Math.cos(th * 5.0 - phi * 3.0 + seed * 2.0);
          const x = Math.sin(phi) * Math.cos(th) * rx * bump;
          const y = Math.cos(phi) * ry * bump;
          const z = Math.sin(phi) * Math.sin(th) * rz * bump;
          row.push([cx + x, cy + y, cz + z, x/rx, y/ry, z/rz]);
        }
        pts.push(row);
      }
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < segs; s++) {
          const p00=pts[r][s], p10=pts[r][s+1], p01=pts[r+1][s], p11=pts[r+1][s+1];
          const n = p => { const l=Math.hypot(p[3],p[4],p[5])||1; return [p[3]/l,p[4]/l,p[5]/l]; };
          // Outward CCW winding so sun lights upper foliage canopies cleanly
          this.addQuad([p00[0],p00[1],p00[2]], [p10[0],p10[1],p10[2]], [p11[0],p11[1],p11[2]], [p01[0],p01[1],p01[2]], n(p00), n(p10), n(p11), n(p01));
        }
      }
    }
    build() {
      const bP = gl.createBuffer(), bN = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.pos), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.norm), gl.STATIC_DRAW);
      return { bP, bN, count: this.pos.length / 3 };
    }
  }

  // 3A. Build Tapered 140m Wind Turbine Components
  const meshWtgPad = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, -0.015, 0, 0.046, 0.036, 0.024, 16, true, false);
    return g.build();
  })();
  const meshWtgShadow = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, 0.005, 0, 0.072, 0.072, 0.001, 18, true, false);
    return g.build();
  })();
  const meshWtgShadowStreak = (() => {
    // Elongated soft ground shadow along +Z, rotated dynamically opposite sunDir.xz
    const g = new GeomBuilder();
    g.addQuad([-0.020, 0.006, 0.0], [0.020, 0.006, 0.0], [0.011, 0.006, 1.0], [-0.011, 0.006, 1.0], [0,1,0],[0,1,0],[0,1,0],[0,1,0]);
    return g.build();
  })();
  const meshWtgTower = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, 0, 0, 0.016, 0.0095, 0.31, 16, true, false);
    return g.build();
  })();
  const meshWtgNacelle = (() => {
    const g = new GeomBuilder();
    // Main aerodynamic nacelle housing along +Z (front) to -Z (rear)
    g.addBox(0, -0.012, -0.012, 0.028, 0.024, 0.068);
    // Tapered rear cooler cowl
    g.addBox(0, -0.009, -0.052, 0.022, 0.018, 0.016);
    // Forward conical rotor nose spinner (+Z)
    const segs = 14, z0 = 0.022, z1 = 0.056, r0 = 0.013;
    for (let i = 0; i < segs; i++) {
      const a0=(i/segs)*Math.PI*2, a1=((i+1)/segs)*Math.PI*2;
      const p0=[Math.cos(a0)*r0, Math.sin(a0)*r0, z0];
      const p1=[Math.cos(a1)*r0, Math.sin(a1)*r0, z0];
      const tip=[0, 0, z1];
      g.addTri(p0, p1, tip);
    }
    return g.build();
  })();
  const meshWtgBeacon = (() => {
    const g = new GeomBuilder();
    g.addOrganicCanopy(0, 0.019, -0.028, 0.0065, 0.0065, 0.0065, 5, 8, 0);
    return g.build();
  })();
  const meshPylonBeacon = (() => {
    const g = new GeomBuilder();
    g.addOrganicCanopy(0, 0, 0, 0.007, 0.007, 0.007, 5, 8, 0);
    return g.build();
  })();
  const meshWtgBlade = (() => {
    // Swept tapered aerodynamic airfoil blade extending along +Y from 0 to 0.175 km
    const g = new GeomBuilder();
    const stations = [
      { y: 0.005, c: 0.0055, t: 0.0045, xOff: 0.0 },
      { y: 0.032, c: 0.0125, t: 0.0042, xOff: -0.002 },
      { y: 0.085, c: 0.0092, t: 0.0028, xOff: -0.0015 },
      { y: 0.145, c: 0.0050, t: 0.0016, xOff: 0.0 },
      { y: 0.178, c: 0.0016, t: 0.0008, xOff: 0.001 }
    ];
    for (let i = 0; i < stations.length - 1; i++) {
      const s0 = stations[i], s1 = stations[i + 1];
      const ring = s => [
        [s.xOff - s.c*0.35, s.y,  s.t*0.5],
        [s.xOff + s.c*0.65, s.y,  0.0],
        [s.xOff - s.c*0.35, s.y, -s.t*0.5],
        [s.xOff - s.c*0.55, s.y,  0.0]
      ];
      const r0 = ring(s0), r1 = ring(s1);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        g.addQuad(r0[k], r0[kn], r1[kn], r1[k]);
      }
    }
    return g.build();
  })();

  // 3B. Open-Frame 2x66 kV Steel Lattice Pylon (4-legged X-braced tower + double cross-arms)
  const PYLON_ARM_Y1 = 0.118, PYLON_ARM_Y2 = 0.156, PYLON_ARM_W1 = 0.068, PYLON_ARM_W2 = 0.056, PYLON_PEAK_Y = 0.184;
  const meshPylonSteel = (() => {
    const g = new GeomBuilder();
    const tiers = [
      { y: -0.012, w: 0.032 },
      { y:  0.038, w: 0.024 },
      { y:  0.082, w: 0.017 },
      { y:  0.118, w: 0.012 },
      { y:  0.156, w: 0.009 }
    ];
    const corners = t => [[-t.w, t.y, -t.w], [t.w, t.y, -t.w], [t.w, t.y, t.w], [-t.w, t.y, t.w]];
    for (let i = 0; i < tiers.length - 1; i++) {
      const c0 = corners(tiers[i]), c1 = corners(tiers[i + 1]);
      for (let k = 0; k < 4; k++) {
        const kn = (k + 1) % 4;
        // Main corner leg
        g.addStrut(c0[k], c1[k], 0.0026);
        // Horizontal collar
        g.addStrut(c1[k], c1[kn], 0.0018);
        // Diagonal X-bracing on each face
        g.addStrut(c0[k], c1[kn], 0.0014);
        g.addStrut(c0[kn], c1[k], 0.0014);
      }
    }
    // Spire peak
    const topC = corners(tiers[tiers.length - 1]);
    const peak = [0, PYLON_PEAK_Y, 0];
    for (let k = 0; k < 4; k++) g.addStrut(topC[k], peak, 0.002);

    // Lower & Upper Double-Circuit Cantilevered Lattice Cross-Arms (along X)
    const addArm = (y, span, halfBase) => {
      const tipL = [-span, y, 0], tipR = [span, y, 0];
      g.addStrut([-halfBase, y, -halfBase], tipL, 0.0022);
      g.addStrut([-halfBase, y,  halfBase], tipL, 0.0022);
      g.addStrut([-halfBase, y + 0.015, 0], tipL, 0.0018);
      g.addStrut([ halfBase, y, -halfBase], tipR, 0.0022);
      g.addStrut([ halfBase, y,  halfBase], tipR, 0.0022);
      g.addStrut([ halfBase, y + 0.015, 0], tipR, 0.0018);
      // Hanging ceramic insulator drops
      g.addStrut(tipL, [-span, y - 0.012, 0], 0.0020);
      g.addStrut(tipR, [ span, y - 0.012, 0], 0.0020);
    };
    addArm(PYLON_ARM_Y1, PYLON_ARM_W1, 0.012);
    addArm(PYLON_ARM_Y2, PYLON_ARM_W2, 0.009);
    return g.build();
  })();

  // 3C. Architectural Casco de Fundo (HER-01: Whitewashed Adobe Walls + Pitched Terracotta Roofs)
  const meshCascoWalls = (() => {
    const g = new GeomBuilder();
    // Terrace base pad
    g.addBox(0, -0.014, 0, 0.14, 0.016, 0.12);
    // Main L-shaped Casa Patronal (West & North wings around courtyard)
    g.addBox(-0.025, 0.002, -0.018, 0.072, 0.018, 0.024);
    g.addBox(-0.048, 0.002,  0.012, 0.024, 0.018, 0.042);
    // Long Timber/Stucco Bodega (East wing)
    g.addBox( 0.036, 0.002,  0.010, 0.026, 0.022, 0.068);
    // Auxiliary caretaker cottage (South)
    g.addBox(-0.012, 0.002,  0.042, 0.034, 0.015, 0.018);
    return g.build();
  })();
  const meshCascoRoofs = (() => {
    const g = new GeomBuilder();
    g.addGableRoof(-0.025, 0.020, -0.018, 0.078, 0.013, 0.030, true);
    g.addGableRoof(-0.048, 0.020,  0.012, 0.030, 0.012, 0.048, false);
    g.addGableRoof( 0.036, 0.024,  0.010, 0.032, 0.015, 0.074, false);
    g.addGableRoof(-0.012, 0.017,  0.042, 0.040, 0.010, 0.024, true);
    return g.build();
  })();

  // 3D. Organic Bosque Maulino Tree Canopy & Trunk
  const meshTreeCanopy = (() => {
    const g = new GeomBuilder();
    g.addOrganicCanopy(0, 0.034, 0, 0.028, 0.024, 0.028, 6, 10, 1.3);
    g.addOrganicCanopy(0.012, 0.044, -0.008, 0.020, 0.018, 0.020, 5, 9, 3.1);
    g.addOrganicCanopy(-0.010, 0.040, 0.010, 0.019, 0.017, 0.019, 5, 9, 5.2);
    return g.build();
  })();
  const meshTreeTrunk = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, -0.01, 0, 0.005, 0.003, 0.034, 6, false, false);
    return g.build();
  })();

  // 3E. ERO-03 Pulsing Hazard Spire + Ground Ring
  const meshHazardBeacon = (() => {
    const g = new GeomBuilder();
    g.addCylinder(0, 0, 0, 0.012, 0.003, 0.17, 10, true, false);
    g.addOrganicCanopy(0, 0.185, 0, 0.017, 0.017, 0.017, 6, 10, 0);
    return g.build();
  })();

  // 3F. POND-01 Organic Oval Water Surface Mesh
  const meshPondWater = (() => {
    const pos = [];
    const segs = 28;
    const rx = 0.068, rz = 0.032;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2;
      const r0 = 1.0 + 0.12 * Math.sin(a0 * 3.0) + 0.06 * Math.cos(a0 * 2.0);
      const r1 = 1.0 + 0.12 * Math.sin(a1 * 3.0) + 0.06 * Math.cos(a1 * 2.0);
      pos.push(
        0, 0, 0,
        Math.cos(a0)*rx*r0, 0, Math.sin(a0)*rz*r0,
        Math.cos(a1)*rx*r1, 0, Math.sin(a1)*rz*r1
      );
    }
    const bP = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    return { bP, count: pos.length / 3 };
  })();

  // Deterministic Bosque Maulino tree clusters inside verified ECO-01 & ECO-02 sanctuaries
  const TREE_GROVES = [];
  function seedGrove(cLat, cLon, count, spreadLat, spreadLon, seedOffset) {
    for (let i = 0; i < count; i++) {
      const h1 = Math.sin((i + seedOffset) * 12.9898) * 43758.5453;
      const h2 = Math.sin((i + seedOffset) * 78.233) * 43758.5453;
      const r1 = h1 - Math.floor(h1), r2 = h2 - Math.floor(h2);
      const ang = r1 * Math.PI * 2;
      const rad = Math.sqrt(r2);
      TREE_GROVES.push({
        lat: cLat + Math.cos(ang) * rad * spreadLat,
        lon: cLon + Math.sin(ang) * rad * spreadLon,
        scale: 0.78 + ((i * 37) % 10) * 0.065,
        rotY: ang,
        tint: [0.06 + (i % 3) * 0.025, 0.24 + (i % 4) * 0.045, 0.11 + (i % 3) * 0.02]
      });
    }
  }
  seedGrove(-35.427875, -72.324715, 22, 0.0020, 0.0024, 1);  // ECO-01 Tier-1 Bosque Maulino canyon
  seedGrove(-35.452500, -72.326000, 14, 0.0014, 0.0022, 40); // ECO-02 Rio Purapel riparian gallery

  // =========================================================================
  // 4. 256x256 HD Terrain Mesh + 4-Sided Geological Pedestal Skirt Buffers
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

  // Geological Pedestal Skirt VAO
  const SKIRT_BASE_Y = -0.22;
  const vaoSkirt = gl.createVertexArray();
  const bufSPos = gl.createBuffer(), bufSNorm = gl.createBuffer(), bufSDepth = gl.createBuffer();
  let skirtCount = 0;

  let exag = 1.8;
  function rebuildTerrainAndSkirt() {
    const span = Math.max(1e-3, DEM_MAX - DEM_MIN);
    for (let r = 0; r < N; r++) {
      const z = (r / (N - 1) - 0.5) * D_KM;
      for (let c = 0; c < N; c++) {
        const idx = r * N + c;
        const x = (c / (N - 1) - 0.5) * W_KM;
        const y = elevToWorldY(DEM[idx], exag);
        terrainPos[idx * 3] = x;
        terrainPos[idx * 3 + 1] = y;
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
        const hL = terrainPos[(r * N + c0) * 3 + 1], hR = terrainPos[(r * N + c1) * 3 + 1];
        const hU = terrainPos[(r0 * N + c) * 3 + 1], hD = terrainPos[(r1 * N + c) * 3 + 1];
        const nx = -(hR - hL) / ((c1 - c0) * dx);
        const nz = -(hD - hU) / ((r1 - r0) * dz);
        const ny = 1.0;
        const len = Math.hypot(nx, ny, nz) || 1;
        const idx = (r * N + c) * 3;
        terrainNorm[idx] = nx / len; terrainNorm[idx + 1] = ny / len; terrainNorm[idx + 2] = nz / len;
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

    // Extrude 4 perimeter walls cleanly down to SKIRT_BASE_Y
    const sPos = [], sNorm = [], sDepth = [];
    function pushEdge(getRC, outN) {
      for (let i = 0; i < N - 1; i++) {
        const [r0, c0] = getRC(i), [r1, c1] = getRC(i + 1);
        const i0 = (r0 * N + c0) * 3, i1 = (r1 * N + c1) * 3;
        const t0 = [terrainPos[i0], terrainPos[i0+1], terrainPos[i0+2]];
        const t1 = [terrainPos[i1], terrainPos[i1+1], terrainPos[i1+2]];
        const b0 = [t0[0], SKIRT_BASE_Y, t0[2]];
        const b1 = [t1[0], SKIRT_BASE_Y, t1[2]];
        sPos.push(...t0, ...b0, ...b1, ...t0, ...b1, ...t1);
        for (let k = 0; k < 6; k++) sNorm.push(...outN);
        sDepth.push(0, 1, 1, 0, 1, 0);
      }
    }
    pushEdge(i => [0, i], [0, 0, -1]);            // North wall
    pushEdge(i => [N - 1, N - 1 - i], [0, 0, 1]); // South wall
    pushEdge(i => [i, N - 1], [1, 0, 0]);         // East wall
    pushEdge(i => [N - 1 - i, 0], [-1, 0, 0]);    // West wall
    // Solid dark base floor cap
    const hx = W_KM * 0.5, hz = D_KM * 0.5;
    sPos.push(-hx,SKIRT_BASE_Y,-hz, hx,SKIRT_BASE_Y,-hz, hx,SKIRT_BASE_Y,hz, -hx,SKIRT_BASE_Y,-hz, hx,SKIRT_BASE_Y,hz, -hx,SKIRT_BASE_Y,hz);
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
  // 5. Dynamic Overlays (Fresnel Ribbons & 6-Conductor 66kV Catenary Wires)
  // =========================================================================
  function buildRibbonMesh(pts, heightKm, closed = false) {
    const dense = [];
    const total = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < total; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      const steps = 10;
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    if (!closed) dense.push(pts[pts.length - 1]);
    else dense.push(dense[0]);

    const pos = [], vv = [];
    for (let i = 0; i < dense.length - 1; i++) {
      const p0 = latLonToWorld(dense[i][0], dense[i][1], exag, 0.005);
      const p1 = latLonToWorld(dense[i + 1][0], dense[i + 1][1], exag, 0.005);
      const t0 = [p0[0], p0[1] + heightKm, p0[2]];
      const t1 = [p1[0], p1[1] + heightKm, p1[2]];
      pos.push(...p0, ...p1, ...t1, ...p0, ...t1, ...t0);
      vv.push(0, 0, 1, 0, 1, 1);
    }
    const bP = gl.createBuffer(), bV = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, bV); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vv), gl.STATIC_DRAW);
    return { bP, bV, count: pos.length / 3 };
  }

  // Compute pylon yaw perpendicular to 66kV corridor direction (140.1 deg SE)
  const PYLON_YAW = 0.72;
  const PYLON_SCALE = 1.12;
  function buildMultiCatenary66kV(towers) {
    const g = new GeomBuilder();
    const cosY = Math.cos(PYLON_YAW), sinY = Math.sin(PYLON_YAW);
    // 5 conductor attachment points scaled identically to rendered pylon (1.12x)
    const offsets = [
      [-PYLON_ARM_W1 * PYLON_SCALE, (PYLON_ARM_Y1 - 0.012) * PYLON_SCALE],
      [ PYLON_ARM_W1 * PYLON_SCALE, (PYLON_ARM_Y1 - 0.012) * PYLON_SCALE],
      [-PYLON_ARM_W2 * PYLON_SCALE, (PYLON_ARM_Y2 - 0.012) * PYLON_SCALE],
      [ PYLON_ARM_W2 * PYLON_SCALE, (PYLON_ARM_Y2 - 0.012) * PYLON_SCALE],
      [ 0.0,                         PYLON_PEAK_Y * PYLON_SCALE]
    ];
    for (let i = 0; i < towers.length - 1; i++) {
      const baseA = latLonToWorld(towers[i].lat, towers[i].lon, exag, 0);
      const baseB = latLonToWorld(towers[i + 1].lat, towers[i + 1].lon, exag, 0);
      for (const [ox, oy] of offsets) {
        const ax = baseA[0] + cosY * ox, ay = baseA[1] + oy, az = baseA[2] - sinY * ox;
        const bx = baseB[0] + cosY * ox, by = baseB[1] + oy, bz = baseB[2] - sinY * ox;
        const segs = 12;
        let prev = [ax, ay, az];
        for (let s = 1; s <= segs; s++) {
          const t = s / segs;
          const sag = -0.028 * 4.0 * t * (1.0 - t);
          const cur = [ax + (bx - ax) * t, ay + (by - ay) * t + sag, az + (bz - az) * t];
          g.addStrut(prev, cur, oy === PYLON_PEAK_Y * PYLON_SCALE ? 0.0014 : 0.0021);
          prev = cur;
        }
      }
    }
    return g.build();
  }

  let ribbons = {};
  let wire66Mesh = null;
  function rebuildOverlayRibbons() {
    Object.values(ribbons).forEach(r => { if (r && r.bP) { gl.deleteBuffer(r.bP); gl.deleteBuffer(r.bV); } });
    if (wire66Mesh) { gl.deleteBuffer(wire66Mesh.bP); gl.deleteBuffer(wire66Mesh.bN); }
    ribbons = {
      south: buildRibbonMesh(PAYLOAD.polygons.south_block_wgs84, 0.072, true),
      north: buildRibbonMesh(PAYLOAD.polygons.north_block_wgs84, 0.072, true),
      uchile: buildRibbonMesh(PAYLOAD.polygons.excluded_uchile_station_wgs84, 0.058, true),
      setback66: buildRibbonMesh(PAYLOAD.setback_66kv_poly, 0.145, true),
      fault0: buildRibbonMesh(PAYLOAD.faults[0].pts, 0.11, false),
      fault1: buildRibbonMesh(PAYLOAD.faults[1].pts, 0.11, false)
    };
    wire66Mesh = buildMultiCatenary66kV(PAYLOAD.towers_66kv);
  }

  // =========================================================================
  // 6. 2048x2048 Draped HD Texture Compositor (with Anisotropic Mipmaps)
  // =========================================================================
  const TEX_SZ = 2048;
  const texCanvas = document.createElement("canvas");
  texCanvas.width = TEX_SZ; texCanvas.height = TEX_SZ;
  const tctx = texCanvas.getContext("2d");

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

  const LEGENDS = {
    satellite: "<strong>Satellite HD Orthophoto (z15, 2048px):</strong> Photorealistic true-color Google Satellite draped over 256×256 AWS Terrarium DEM with baked 8-direction Horizon AO.",
    cadastre: "<strong>Cadastre (~1,109 ha) &amp; Roads:</strong> Cyan = South Block (~646 ha) · Gold = North Block (~463 ha) · Green = Excluded U. de Chile Station (392 ha) · White = SEREMI Ruta L-30-M.",
    wind: "<strong>Wind Energy &amp; 66 kV Setback:</strong> Thermal ridge altitude + SSE→NNW dominant wind vectors (87.3% energy) + Red = 330 m 66 kV fall-zone exclusion corridor.",
    geology: "<strong>Geology &amp; 3-Tier Etchplains:</strong> Slate &lt;300 m Gorge · Teal 300–375 m Coipué · Ochre 375–475 m La Meseta · Red ≥475 m Agua Buena + conjugate faults.",
    erosion: "<strong>Erosion &amp; RUSLE Slope Risk:</strong> Dark = gentle ridges · Bright Orange/Yellow = &gt;20°–38° active <em>maicillo</em> gully scarps (117.8 mm storm risk).",
    hydrology: "<strong>Hydrology, Wetlands &amp; Bosque Maulino:</strong> Cyan = moist quebrada floors &amp; <em>pantanillos</em> + SEREMI hydrography + Emerald = Tier-1 native forest refugia."
  };

  function drawPolyOnTex(pts, fill, stroke, lineW = 5, dashed = false) {
    tctx.save();
    tctx.beginPath();
    pts.forEach(([lat, lon], i) => {
      const [u, v] = latLonToUV(lat, lon);
      if (i === 0) tctx.moveTo(u * TEX_SZ, v * TEX_SZ);
      else tctx.lineTo(u * TEX_SZ, v * TEX_SZ);
    });
    tctx.closePath();
    if (fill) { tctx.fillStyle = fill; tctx.fill(); }
    if (stroke) {
      tctx.strokeStyle = stroke; tctx.lineWidth = lineW;
      if (dashed) tctx.setLineDash([18, 12]);
      tctx.stroke();
    }
    tctx.restore();
  }
  function drawLinesOnTex(lines, stroke, lineW = 4.5, dashed = false) {
    tctx.save();
    tctx.strokeStyle = stroke; tctx.lineWidth = lineW;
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
  function rasterizeGridToTex(colorFn) {
    const tmp = document.createElement("canvas");
    tmp.width = N; tmp.height = N;
    const c2 = tmp.getContext("2d");
    const im = c2.createImageData(N, N);
    for (let i = 0; i < N * N; i++) {
      const [r, g, b, a] = colorFn(i);
      im.data[i*4]=r; im.data[i*4+1]=g; im.data[i*4+2]=b; im.data[i*4+3]=a;
    }
    c2.putImageData(im, 0, 0);
    tctx.imageSmoothingEnabled = true;
    tctx.drawImage(tmp, 0, 0, TEX_SZ, TEX_SZ);
  }
  function turboColor(t) {
    t = Math.max(0, Math.min(1, t));
    return [
      Math.round(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(4*t - 3)))),
      Math.round(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(4*t - 2)))),
      Math.round(255 * Math.min(1, Math.max(0, 1.5 - Math.abs(4*t - 1)))),
      255
    ];
  }
  function infernoColor(t) {
    t = Math.max(0, Math.min(1, t));
    return [
      Math.round(255 * Math.pow(t, 0.55)),
      Math.round(255 * Math.pow(Math.max(0, (t - 0.25) / 0.75), 1.35)),
      Math.round(255 * (t < 0.45 ? t * 1.15 : Math.max(0, (1 - t) * 0.6))),
      255
    ];
  }

  const satImg = new Image();
  let satReady = false;
  let currentSurface = "satellite";

  function buildSurfaceTexture(mode) {
    currentSurface = mode;
    tctx.clearRect(0, 0, TEX_SZ, TEX_SZ);
    if (satReady) tctx.drawImage(satImg, 0, 0, TEX_SZ, TEX_SZ);
    else { tctx.fillStyle = "#18241c"; tctx.fillRect(0, 0, TEX_SZ, TEX_SZ); }

    if (mode === "satellite") {
      // Pure photorealistic satellite orthophoto with ultra-subtle SEREMI road hint
      drawLinesOnTex(PAYLOAD.seremi_roads, "rgba(255,255,255,0.28)", 3.0);
    } else if (mode === "cadastre") {
      tctx.fillStyle = "rgba(8,14,22,0.18)";
      tctx.fillRect(0, 0, TEX_SZ, TEX_SZ);
      drawPolyOnTex(PAYLOAD.polygons.south_block_wgs84, "rgba(34,211,238,0.20)", "#22d3ee", 8);
      drawPolyOnTex(PAYLOAD.polygons.north_block_wgs84, "rgba(251,191,36,0.20)", "#fbbf24", 8);
      drawPolyOnTex(PAYLOAD.polygons.excluded_uchile_station_wgs84, "rgba(52,211,153,0.20)", "#34d399", 7, true);
      drawLinesOnTex(PAYLOAD.seremi_roads, "rgba(255,255,255,0.90)", 6.0);
    } else if (mode === "wind") {
      tctx.save(); tctx.globalAlpha = 0.68;
      rasterizeGridToTex(i => turboColor((DEM[i] - 240) / (DEM_MAX - 240)));
      tctx.restore();
      drawPolyOnTex(PAYLOAD.polygons.south_block_wgs84, null, "rgba(255,255,255,0.85)", 6);
      drawPolyOnTex(PAYLOAD.polygons.north_block_wgs84, null, "rgba(255,255,255,0.85)", 6);
      drawPolyOnTex(PAYLOAD.setback_66kv_poly, "rgba(239,68,68,0.42)", "#ef4444", 7, true);
      tctx.save();
      tctx.strokeStyle = "rgba(255,255,255,0.72)"; tctx.lineWidth = 5;
      for (let gx = 320; gx <= 1760; gx += 360) {
        for (let gy = 360; gy <= 1760; gy += 360) {
          const dx = -32, dy = -88;
          tctx.beginPath(); tctx.moveTo(gx, gy); tctx.lineTo(gx + dx, gy + dy); tctx.stroke();
          tctx.beginPath(); tctx.moveTo(gx + dx, gy + dy); tctx.lineTo(gx + dx + 16, gy + dy + 22);
          tctx.moveTo(gx + dx, gy + dy); tctx.lineTo(gx + dx - 14, gy + dy + 26); tctx.stroke();
        }
      }
      tctx.restore();
    } else if (mode === "geology") {
      tctx.save(); tctx.globalAlpha = 0.72;
      rasterizeGridToTex(i => {
        const e = DEM[i];
        if (e < 300) return [56, 86, 128, 255];
        if (e < 375) return [45, 148, 122, 255];
        if (e < 475) return [208, 162, 62, 255];
        return [196, 78, 52, 255];
      });
      tctx.restore();
      drawLinesOnTex(PAYLOAD.faults.map(f => f.pts), "#f0abfc", 9, true);
      drawPolyOnTex(PAYLOAD.polygons.south_block_wgs84, null, "rgba(255,255,255,0.75)", 5);
      drawPolyOnTex(PAYLOAD.polygons.north_block_wgs84, null, "rgba(255,255,255,0.75)", 5);
    } else if (mode === "erosion") {
      tctx.save(); tctx.globalAlpha = 0.72;
      rasterizeGridToTex(i => infernoColor(SLOPE_DEG[i] / 30.0));
      tctx.restore();
      drawLinesOnTex(PAYLOAD.seremi_roads, "rgba(255,255,255,0.78)", 4.5);
      drawPolyOnTex(PAYLOAD.polygons.south_block_wgs84, null, "#22d3ee", 6);
      drawPolyOnTex(PAYLOAD.polygons.north_block_wgs84, null, "#fbbf24", 6);
    } else if (mode === "hydrology") {
      tctx.save(); tctx.globalAlpha = 0.68;
      rasterizeGridToTex(i => {
        const c = Math.max(0, Math.min(1, (CONCAVITY[i] + 2.0) / 14.0));
        return [Math.round(14 + c * 60), Math.round(35 + c * 195), Math.round(52 + c * 203), 255];
      });
      tctx.restore();
      drawLinesOnTex(PAYLOAD.seremi_hydro, "#38bdf8", 7.0);
      drawLinesOnTex(PAYLOAD.seremi_roads, "rgba(255,255,255,0.55)", 4.0);
      [[-35.427875, -72.324715, 72], [-35.4525, -72.326, 56]].forEach(([lat, lon, rad]) => {
        const [u, v] = latLonToUV(lat, lon);
        tctx.beginPath(); tctx.arc(u * TEX_SZ, v * TEX_SZ, rad, 0, Math.PI * 2);
        tctx.fillStyle = "rgba(16,185,129,0.45)"; tctx.fill();
        tctx.strokeStyle = "#34d399"; tctx.lineWidth = 6; tctx.stroke();
      });
    }
    uploadTerrainTexture();
    document.getElementById("layerLegend").innerHTML = LEGENDS[mode];
    document.getElementById("hudMode").textContent = "Layer: " + mode.charAt(0).toUpperCase() + mode.slice(1);
  }

  // =========================================================================
  // 7. Camera State, Lighting Controls & Smooth Interaction
  // =========================================================================
  const CAM_PRESETS = {
    overview: { yaw: 0.62, pitch: 0.42, dist: 7.9, tx: -0.15, ty: 0.36, tz: 0.10 },
    north66:  { yaw: -0.55, pitch: 0.34, dist: 2.85, tx: 0.60, ty: 0.62, tz: -1.35 },
    z1wind:   { yaw: 0.48, pitch: 0.32, dist: 2.95, tx: 0.38, ty: 0.72, tz: 1.85 },
    casco:    { yaw: 0.85, pitch: 0.38, dist: 2.25, tx: -0.38, ty: 0.48, tz: 0.32 },
    eco01:    { yaw: -0.30, pitch: 0.42, dist: 2.35, tx: 0.25, ty: 0.56, tz: -1.18 },
    topdown:  { yaw: 0.0, pitch: 1.48, dist: 9.4, tx: -0.15, ty: 0.35, tz: 0.0 }
  };
  const LIGHT_PRESETS = {
    golden:  { elev: 21, azim: 298 },
    morning: { elev: 34, azim: 68 },
    midday:  { elev: 62, azim: 18 }
  };

  let cam = { ...CAM_PRESETS.overview };
  let camTarget = null;
  let sunElevDeg = LIGHT_PRESETS.golden.elev;
  let sunAzimDeg = LIGHT_PRESETS.golden.azim;
  const layers = { boundaries: true, turbines: true, grid66: true, geology: false, erosion: true, eco: true, pins: true };

  function getSunVector() {
    const el = sunElevDeg * Math.PI / 180;
    const az = sunAzimDeg * Math.PI / 180;
    return [Math.cos(el) * Math.sin(az), Math.sin(el), -Math.cos(el) * Math.cos(az)];
  }

  let dragging = false, panMode = false, lastX = 0, lastY = 0;
  canvas.addEventListener("pointerdown", e => {
    dragging = true; panMode = (e.button === 2 || e.shiftKey);
    lastX = e.clientX; lastY = e.clientY; camTarget = null;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", e => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    if (panMode) {
      const s = cam.dist * 0.0017;
      cam.tx -= (Math.cos(cam.yaw) * dx - Math.sin(cam.yaw) * dy) * s;
      cam.tz -= (Math.sin(cam.yaw) * dx + Math.cos(cam.yaw) * dy) * s;
    } else {
      cam.yaw -= dx * 0.006;
      cam.pitch = Math.max(0.12, Math.min(1.52, cam.pitch + dy * 0.006));
    }
  });
  canvas.addEventListener("pointerup", () => dragging = false);
  canvas.addEventListener("contextmenu", e => e.preventDefault());

  // Two-finger mobile pinch-to-zoom support
  const activePointers = new Map();
  let lastPinchDist = null;
  canvas.addEventListener("pointerdown", e => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      dragging = false;
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  });
  canvas.addEventListener("pointermove", e => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist && d > 0) {
        cam.dist = Math.max(1.25, Math.min(15.5, cam.dist * (lastPinchDist / d)));
        camTarget = null;
      }
      lastPinchDist = d;
    }
  });
  const clearPtr = e => { activePointers.delete(e.pointerId); if (activePointers.size < 2) lastPinchDist = null; };
  canvas.addEventListener("pointerup", clearPtr);
  canvas.addEventListener("pointercancel", clearPtr);

  canvas.addEventListener("wheel", e => {
    e.preventDefault(); camTarget = null;
    cam.dist = Math.max(1.25, Math.min(15.5, cam.dist * (1 + e.deltaY * 0.001)));
  }, { passive: false });

  // =========================================================================
  // 8. 12 Floating Verified Ground Pins & Inspector
  // =========================================================================
  const pinsLayer = document.getElementById("pinsLayer");
  const pinColor = d => d.includes("wind") ? "#f97316" : d.includes("erosion") ? "#f43f5e" : d.includes("heritage") || d.includes("eco") ? "#10b981" : "#38bdf8";
  const pinEls = PAYLOAD.pins.map(p => {
    const el = document.createElement("button");
    el.className = "pin-dot";
    el.innerHTML = `<span class="pin-dot-circle" style="background:${pinColor(p.domain)}"></span><span>${p.id}</span><span class="pin-stem"></span>`;
    el.addEventListener("click", e => {
      e.stopPropagation();
      openInspector(p);
      const [wx, wy, wz] = latLonToWorld(p.lat, p.lon, exag, 0.05);
      camTarget = { yaw: cam.yaw, pitch: 0.42, dist: 2.55, tx: wx, ty: wy, tz: wz };
    });
    pinsLayer.appendChild(el);
    return { p, el };
  });

  function openInspector(p) {
    const [u, v] = latLonToUV(p.lat, p.lon);
    const elv = sampleElevM(u, v).toFixed(0);
    document.getElementById("inspId").textContent = p.id;
    document.getElementById("inspTier").textContent = p.tier;
    document.getElementById("inspName").textContent = p.name;
    document.getElementById("inspMeta").textContent = `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)} · ~${elv} m ASL`;
    document.getElementById("inspSummary").textContent = p.summary;
    document.getElementById("inspMaps").href = p.maps_url;
    document.getElementById("inspCopy").onclick = function() {
      navigator.clipboard.writeText(`${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`);
      this.textContent = "Copied!"; setTimeout(() => this.textContent = "Copy Coords", 1200);
    };
    document.getElementById("inspector").classList.remove("hidden");
  }
  document.getElementById("closeInspector").addEventListener("click", () => {
    document.getElementById("inspector").classList.add("hidden");
  });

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
  // 9. Draw Helpers & 60-FPS PBR Render Loop
  // =========================================================================
  const uLocPBR = {
    uMVP: gl.getUniformLocation(progPBR, "uMVP"),
    uModel: gl.getUniformLocation(progPBR, "uModel"),
    uColor: gl.getUniformLocation(progPBR, "uColor"),
    uSunDir: gl.getUniformLocation(progPBR, "uSunDir"),
    uCamPos: gl.getUniformLocation(progPBR, "uCamPos"),
    uSunElev01: gl.getUniformLocation(progPBR, "uSunElev01"),
    uRoughness: gl.getUniformLocation(progPBR, "uRoughness"),
    uMetallic: gl.getUniformLocation(progPBR, "uMetallic"),
    uEmissive: gl.getUniformLocation(progPBR, "uEmissive")
  };

  function drawPBR(mesh, mvp, model, color, sunDir, eye, sunElev01, roughness = 0.55, metallic = 0.0, emissive = 0.0) {
    gl.useProgram(progPBR);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bP);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bN);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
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

  function drawRibbon(mesh, mvp, color, animTime, striped = 0.0) {
    gl.useProgram(progRibbon);
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bP);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.bV);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 0, 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(progRibbon, "uMVP"), false, mvp);
    gl.uniform4fv(gl.getUniformLocation(progRibbon, "uColor"), color);
    gl.uniform1f(gl.getUniformLocation(progRibbon, "uTime"), animTime);
    gl.uniform1f(gl.getUniformLocation(progRibbon, "uStripe"), striped);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  let dataReady = false;
  let animTime = 0;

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
    animTime = ts * 0.001;
    resizeCanvas();
    if (!dataReady) return;

    if (camTarget) {
      let done = true;
      for (const k of ["yaw","pitch","dist","tx","ty","tz"]) {
        const diff = camTarget[k] - cam[k];
        if (Math.abs(diff) > 0.003) { cam[k] += diff * 0.11; done = false; }
        else cam[k] = camTarget[k];
      }
      if (done) camTarget = null;
    } else if (document.getElementById("autoOrbitChk").checked && !dragging) {
      cam.yaw += 0.0018;
    }

    const eye = [
      cam.tx + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
      cam.ty + cam.dist * Math.sin(cam.pitch),
      cam.tz + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw)
    ];
    const aspect = canvas.width / Math.max(1, canvas.height);
    const proj = M4.perspective(42 * Math.PI / 180, aspect, 0.06, 80.0);
    const view = M4.lookAt(eye, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
    const mvp = M4.mul(proj, view);
    const invVP = M4.invert(mvp);
    const sunDir = getSunVector();
    const sunElev01 = (sunElevDeg - 5.0) / 70.0;

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.BLEND);

    // PASS 1: Physical Rayleigh/Mie Sky Dome
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.useProgram(progSky);
    gl.bindVertexArray(null);
    gl.uniformMatrix4fv(gl.getUniformLocation(progSky, "uInvVP"), false, invVP);
    gl.uniform3fv(gl.getUniformLocation(progSky, "uCamPos"), eye);
    gl.uniform3fv(gl.getUniformLocation(progSky, "uSunDir"), sunDir);
    gl.uniform1f(gl.getUniformLocation(progSky, "uSunElev01"), sunElev01);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true);
    gl.enable(gl.DEPTH_TEST);

    // PASS 2: 256x256 HD Terrain Mesh (130,050 Triangles + Baked HBAO + 2048px Aniso Texture)
    gl.useProgram(progTerrain);
    gl.bindVertexArray(vaoTerrain);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, terrainTex);
    gl.uniform1i(gl.getUniformLocation(progTerrain, "uTex"), 0);
    gl.uniformMatrix4fv(gl.getUniformLocation(progTerrain, "uMVP"), false, mvp);
    gl.uniform3fv(gl.getUniformLocation(progTerrain, "uSunDir"), sunDir);
    gl.uniform3fv(gl.getUniformLocation(progTerrain, "uCamPos"), eye);
    gl.uniform1f(gl.getUniformLocation(progTerrain, "uSunElev01"), sunElev01);
    gl.uniform1f(gl.getUniformLocation(progTerrain, "uIsPhotoMode"), currentSurface === "satellite" || currentSurface === "cadastre" ? 1.0 : 0.35);
    gl.uniform1f(gl.getUniformLocation(progTerrain, "uTime"), animTime);
    gl.drawElements(gl.TRIANGLES, terrainIdx.length, gl.UNSIGNED_INT, 0);

    // PASS 3: Geological Cross-Section Pedestal Skirt (Batolito Costero)
    gl.useProgram(progSkirt);
    gl.bindVertexArray(vaoSkirt);
    gl.uniformMatrix4fv(gl.getUniformLocation(progSkirt, "uMVP"), false, mvp);
    gl.uniform3fv(gl.getUniformLocation(progSkirt, "uSunDir"), sunDir);
    gl.uniform3fv(gl.getUniformLocation(progSkirt, "uCamPos"), eye);
    gl.uniform1f(gl.getUniformLocation(progSkirt, "uSunElev01"), sunElev01);
    gl.drawArrays(gl.TRIANGLES, 0, skirtCount);
    gl.bindVertexArray(null);

    // PASS 4: Opaque High-Detail Procedural 3D Assets
    const idMat = M4.identity();

    if (layers.turbines) {
      const wtgYaw = -0.36; // Facing dominant SSE wind
      const hubFwdX = Math.sin(wtgYaw) * 0.032, hubFwdZ = Math.cos(wtgYaw) * 0.032;
      const beaconPulse = 0.55 + 0.45 * Math.sin(animTime * 4.5);
      for (let i = 0; i < PAYLOAD.turbines_on_estate.length; i++) {
        const wtg = PAYLOAD.turbines_on_estate[i];
        const [x, y, z] = latLonToWorld(wtg.lat, wtg.lon, exag, 0);
        // Concrete foundation pad
        drawPBR(meshWtgPad, mvp, M4.trs(x, y, z, 0, 0, 1, 1, 1), [0.58, 0.59, 0.57, 1.0], sunDir, eye, sunElev01, 0.88, 0.0, 0.0);
        // Tapered steel monopole tower
        drawPBR(meshWtgTower, mvp, M4.trs(x, y, z, 0, 0, 1, 1, 1), [0.92, 0.94, 0.96, 1.0], sunDir, eye, sunElev01, 0.30, 0.25, 0.0);
        // Sculpted nacelle + conical spinner
        drawPBR(meshWtgNacelle, mvp, M4.trs(x, y + 0.312, z, wtgYaw, 0, 1, 1, 1), [0.90, 0.93, 0.95, 1.0], sunDir, eye, sunElev01, 0.28, 0.25, 0.0);
        // Pulsing red aviation obstruction beacon
        drawPBR(meshWtgBeacon, mvp, M4.trs(x, y + 0.312, z, wtgYaw, 0, 1, 1, 1), [1.0, 0.14, 0.10, 1.0], sunDir, eye, sunElev01, 0.2, 0.0, beaconPulse);
        // 3 Swept Airfoil Rotor Blades rotating smoothly into SSE wind
        for (let b = 0; b < 3; b++) {
          const ang = animTime * 1.65 + i * 0.85 + b * (Math.PI * 2 / 3);
          drawPBR(meshWtgBlade, mvp, M4.trs(x + hubFwdX, y + 0.312, z + hubFwdZ, wtgYaw, ang, 1, 1, 1), [0.96, 0.97, 0.98, 1.0], sunDir, eye, sunElev01, 0.24, 0.15, 0.0);
        }
      }
    }

    if (layers.grid66) {
      for (const tw of PAYLOAD.towers_66kv) {
        const [x, y, z] = latLonToWorld(tw.lat, tw.lon, exag, 0);
        // Galvanized steel open-frame lattice pylon
        drawPBR(meshPylonSteel, mvp, M4.trs(x, y, z, PYLON_YAW, 0, PYLON_SCALE, PYLON_SCALE, PYLON_SCALE), [0.76, 0.79, 0.83, 1.0], sunDir, eye, sunElev01, 0.28, 0.78, 0.0);
        // Centered aviation-orange marker seated directly on pylon peak spire
        drawPBR(meshPylonBeacon, mvp, M4.trs(x, y + PYLON_PEAK_Y * PYLON_SCALE, z, 0, 0, 1.0, 1.0, 1.0), [1.0, 0.42, 0.08, 1.0], sunDir, eye, sunElev01, 0.3, 0.0, 0.85);
      }
      if (wire66Mesh) {
        drawPBR(wire66Mesh, mvp, idMat, [0.85, 0.68, 0.42, 1.0], sunDir, eye, sunElev01, 0.22, 0.85, 0.22);
      }
    }

    if (layers.eco) {
      // HER-01 Architectural Casco de Fundo (whitewashed walls + terracotta gable roofs)
      const [hx, hy, hz] = latLonToWorld(-35.443841, -72.333293, exag, 0);
      drawPBR(meshCascoWalls, mvp, M4.trs(hx, hy, hz, 0.24, 0, 1.25, 1.25, 1.25), [0.92, 0.89, 0.82, 1.0], sunDir, eye, sunElev01, 0.85, 0.0, 0.0);
      drawPBR(meshCascoRoofs, mvp, M4.trs(hx, hy, hz, 0.24, 0, 1.25, 1.25, 1.25), [0.72, 0.28, 0.16, 1.0], sunDir, eye, sunElev01, 0.72, 0.0, 0.0);

      // Organic Bosque Maulino Tree Canopies (ECO-01 & ECO-02)
      for (const t of TREE_GROVES) {
        const [bx, by, bz] = latLonToWorld(t.lat, t.lon, exag, 0);
        const m = M4.trs(bx, by, bz, t.rotY, 0, t.scale, t.scale, t.scale);
        drawPBR(meshTreeTrunk, mvp, m, [0.24, 0.16, 0.10, 1.0], sunDir, eye, sunElev01, 0.92, 0.0, 0.0);
        drawPBR(meshTreeCanopy, mvp, m, [t.tint[0], t.tint[1], t.tint[2], 1.0], sunDir, eye, sunElev01, 0.86, 0.0, 0.0);
      }
    }

    if (layers.erosion) {
      // ERO-03 Pulsing Active Gully Hazard Spire
      const [ex, ey, ez] = latLonToWorld(-35.44319, -72.351322, exag, 0);
      const pulse = 0.95 + 0.15 * Math.sin(animTime * 4.2);
      drawPBR(meshHazardBeacon, mvp, M4.trs(ex, ey, ez, 0, 0, 1, pulse, 1), [0.96, 0.20, 0.30, 1.0], sunDir, eye, sunElev01, 0.30, 0.1, 0.65);

      // POND-01 Animated Specular Reflective Water Basin
      const [px, py, pz] = latLonToWorld(-35.4400, -72.3328, exag, 0.012);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progWater);
      gl.bindVertexArray(null);
      gl.bindBuffer(gl.ARRAY_BUFFER, meshPondWater.bP);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
      gl.uniformMatrix4fv(gl.getUniformLocation(progWater, "uMVP"), false, mvp);
      gl.uniformMatrix4fv(gl.getUniformLocation(progWater, "uModel"), false, M4.trs(px, py, pz, 0.45, 0, 1.25, 1, 1.25));
      gl.uniform3fv(gl.getUniformLocation(progWater, "uSunDir"), sunDir);
      gl.uniform3fv(gl.getUniformLocation(progWater, "uCamPos"), eye);
      gl.uniform1f(gl.getUniformLocation(progWater, "uSunElev01"), sunElev01);
      gl.uniform1f(gl.getUniformLocation(progWater, "uTime"), animTime);
      gl.drawArrays(gl.TRIANGLES, 0, meshPondWater.count);
      gl.disable(gl.BLEND);
    }

    // PASS 5: Soft Ground Contact Shadows + Dynamic Sun-Tracked Turbine Shadows + Fresnel Ribbons
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    if (layers.turbines) {
      const shYaw = Math.atan2(-sunDir[0], -sunDir[2]);
      const shLen = Math.min(0.65, 0.32 / Math.max(0.22, sunDir[1]));
      for (const wtg of PAYLOAD.turbines_on_estate) {
        const [x, y, z] = latLonToWorld(wtg.lat, wtg.lon, exag, 0);
        drawPBR(meshWtgShadow, mvp, M4.trs(x, y, z, 0, 0, 1, 1, 1), [0.02, 0.03, 0.04, 0.32], sunDir, eye, sunElev01, 1.0, 0.0, 1.0);
        drawPBR(meshWtgShadowStreak, mvp, M4.trs(x, y, z, shYaw, 0, 1, 1, shLen), [0.02, 0.03, 0.04, 0.24], sunDir, eye, sunElev01, 1.0, 0.0, 1.0);
      }
    }
    if (layers.boundaries) {
      drawRibbon(ribbons.south, mvp, [0.16, 0.85, 0.96, 0.56], animTime, 0.0);
      drawRibbon(ribbons.north, mvp, [0.98, 0.76, 0.18, 0.56], animTime, 0.0);
      drawRibbon(ribbons.uchile, mvp, [0.22, 0.85, 0.60, 0.46], animTime, 0.0);
    }
    if (layers.grid66) {
      drawRibbon(ribbons.setback66, mvp, [0.96, 0.24, 0.26, 0.42], animTime, 1.0);
    }
    if (layers.geology) {
      drawRibbon(ribbons.fault0, mvp, [0.90, 0.46, 0.98, 0.62], animTime, 0.0);
      drawRibbon(ribbons.fault1, mvp, [0.90, 0.46, 0.98, 0.62], animTime, 0.0);
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // PASS 6: Screen-Space Floating Verified Pins
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    for (const { p, el } of pinEls) {
      if (!layers.pins) { el.style.display = "none"; continue; }
      const [wx, wy, wz] = latLonToWorld(p.lat, p.lon, exag, 0.12);
      const scr = projectToScreen(wx, wy, wz, mvp, cw, ch);
      if (!scr) { el.style.display = "none"; continue; }
      el.style.display = "flex";
      el.style.left = scr[0].toFixed(1) + "px";
      el.style.top = scr[1].toFixed(1) + "px";
      el.style.zIndex = String(Math.round((1 - scr[2]) * 20));
    }
  }

  function loop(ts) {
    renderOnce(ts);
    requestAnimationFrame(loop);
  }

  // =========================================================================
  // 10. Wire UI Controls & Boot Async 256x256 DEM+AO PNG + 2048px Satellite
  // =========================================================================
  const surfBtns = document.querySelectorAll(".surf-btn");
  function selectSurface(mode) {
    surfBtns.forEach(b => {
      const active = b.dataset.surf === mode;
      b.classList.toggle("active", active);
    });
    buildSurfaceTexture(mode);
  }
  surfBtns.forEach(b => b.addEventListener("click", () => selectSurface(b.dataset.surf)));

  document.querySelectorAll(".layer-chk").forEach(chk => {
    chk.addEventListener("change", () => { layers[chk.dataset.layer] = chk.checked; });
  });

  const lightBtns = document.querySelectorAll(".light-btn");
  function selectLighting(preset) {
    const cfg = LIGHT_PRESETS[preset];
    if (!cfg) return;
    sunElevDeg = cfg.elev; sunAzimDeg = cfg.azim;
    document.getElementById("sunElevSlider").value = sunElevDeg;
    document.getElementById("sunAzimSlider").value = sunAzimDeg;
    document.getElementById("sunElevReadout").textContent = sunElevDeg + "°";
    document.getElementById("sunAzimReadout").textContent = sunAzimDeg + "°";
    lightBtns.forEach(b => {
      const a = b.dataset.light === preset;
      b.classList.toggle("active", a);
    });
  }
  lightBtns.forEach(b => b.addEventListener("click", () => selectLighting(b.dataset.light)));

  document.getElementById("sunElevSlider").addEventListener("input", e => {
    sunElevDeg = parseFloat(e.target.value);
    document.getElementById("sunElevReadout").textContent = sunElevDeg + "°";
  });
  document.getElementById("sunAzimSlider").addEventListener("input", e => {
    sunAzimDeg = parseFloat(e.target.value);
    document.getElementById("sunAzimReadout").textContent = sunAzimDeg + "°";
  });
  document.getElementById("exagSlider").addEventListener("input", e => {
    exag = parseFloat(e.target.value);
    document.getElementById("exagReadout").textContent = exag.toFixed(1) + "×";
    if (dataReady) { rebuildTerrainAndSkirt(); rebuildOverlayRibbons(); }
  });

  const camBtns = document.querySelectorAll(".cam-btn");
  function selectCamera(name, instant = false) {
    camBtns.forEach(x => {
      const a = x.dataset.cam === name;
      x.classList.toggle("active", a);
    });
    if (instant) { cam = { ...CAM_PRESETS[name] }; camTarget = null; }
    else { camTarget = { ...CAM_PRESETS[name] }; }
  }
  camBtns.forEach(b => b.addEventListener("click", () => selectCamera(b.dataset.cam)));

  const sidebar = document.getElementById("sidebar");
  let sideOpen = window.innerWidth >= 900;
  function syncSidebar() { sidebar.style.transform = sideOpen ? "translateX(0)" : "translateX(-115%)"; }
  syncSidebar();
  document.getElementById("toggleSidebarBtn").addEventListener("click", () => { sideOpen = !sideOpen; syncSidebar(); });

  // Decode 256x256 RGB PNG (R=hi DEM, G=lo DEM, B=Horizon AO) & 2048px Satellite concurrently
  const demImg = new Image();
  let demLoaded = false;

  function tryBoot() {
    if (!demLoaded || !satReady || dataReady) return;
    // Unpack 16-bit DEM + 8-bit HBAO from lossless PNG
    const c = document.createElement("canvas");
    c.width = N; c.height = N;
    const ctx = c.getContext("2d");
    ctx.drawImage(demImg, 0, 0, N, N);
    const px = ctx.getImageData(0, 0, N, N).data;
    const span = DEM_MAX - DEM_MIN;
    for (let i = 0; i < N * N; i++) {
      const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2];
      DEM[i] = DEM_MIN + ((r * 256 + g) / 65535.0) * span;
      AO[i] = Math.max(0.35, b / 255.0);
    }
    // Compute high-resolution slope & concavity on 256x256 grid
    const dxM = PAYLOAD.width_m / (N - 1), dzM = PAYLOAD.depth_m / (N - 1);
    for (let r = 0; r < N; r++) {
      for (let col = 0; col < N; col++) {
        const r0 = Math.max(0, r - 1), r1 = Math.min(N - 1, r + 1);
        const c0 = Math.max(0, col - 1), c1 = Math.min(N - 1, col + 1);
        const gx = (DEM[r * N + c1] - DEM[r * N + c0]) / ((c1 - c0) * dxM);
        const gz = (DEM[r1 * N + col] - DEM[r0 * N + col]) / ((r1 - r0) * dzM);
        SLOPE_DEG[r * N + col] = Math.atan(Math.hypot(gx, gz)) * 180 / Math.PI;
        let sum = 0, cnt = 0;
        for (let dr = -4; dr <= 4; dr += 2) {
          for (let dc = -4; dc <= 4; dc += 2) {
            const rr = r + dr, cc = col + dc;
            if (rr >= 0 && rr < N && cc >= 0 && cc < N) { sum += DEM[rr * N + cc]; cnt++; }
          }
        }
        CONCAVITY[r * N + col] = (sum / cnt) - DEM[r * N + col];
      }
    }
    rebuildTerrainAndSkirt();
    rebuildOverlayRibbons();
    selectSurface("satellite");
    dataReady = true;
    const badge = document.getElementById("loadingBadge");
    badge.style.opacity = "0";
    setTimeout(() => badge.style.display = "none", 300);
    renderOnce(performance.now());
  }

  demImg.onload = () => { demLoaded = true; tryBoot(); };
  satImg.onload = () => { satReady = true; tryBoot(); };
  demImg.src = demAoUrl;
  satImg.src = satUrl;

  // Deterministic QA hook for headless Chrome visual verification
  window.__PANTANILLOS_QA__ = {
    isReady: () => dataReady,
    setCamera: (name) => { selectCamera(name, true); renderOnce(performance.now()); },
    setCustomCam: (cfg) => { cam = { ...cam, ...cfg }; camTarget = null; renderOnce(performance.now()); },
    setSurface: (mode) => { selectSurface(mode); renderOnce(performance.now()); },
    setLighting: (preset) => { selectLighting(preset); renderOnce(performance.now()); },
    setLayer: (k, v) => {
      layers[k] = v;
      const el = document.querySelector(`.layer-chk[data-layer="${k}"]`);
      if (el) el.checked = v;
      renderOnce(performance.now());
    },
    setSidebar: (open) => { sideOpen = open; syncSidebar(); },
    openPin: (id) => {
      const p = PAYLOAD.pins.find(x => x.id === id);
      if (p) openInspector(p);
    },
    closeInspector: () => document.getElementById("inspector").classList.add("hidden")
  };

  requestAnimationFrame(loop);
}
