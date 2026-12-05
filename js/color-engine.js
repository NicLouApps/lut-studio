/**
 * LUT Studio Mobile - Motor de Cor & Gerador .cube
 * Espaço de cor: Rec.709, Apple Log, S-Log3 (S-Gamut3.Cine)
 * Paridade matemática 1:1 entre GLSL (preview) e JS (exportação .cube).
 */

export const HSL_BANDS = [
  { id: 'red',     name: 'Vermelho',       color: '#ef4444', center: 0,   radius: 32 },
  { id: 'orange',  name: 'Laranja (Pele)', color: '#f97316', center: 30,  radius: 28 },
  { id: 'yellow',  name: 'Amarelo',        color: '#eab308', center: 60,  radius: 32 },
  { id: 'green',   name: 'Verde',          color: '#22c55e', center: 120, radius: 52 },
  { id: 'cyan',    name: 'Ciano',          color: '#06b6d4', center: 180, radius: 42 },
  { id: 'blue',    name: 'Azul',           color: '#3b82f6', center: 240, radius: 48 },
  { id: 'magenta', name: 'Magenta',        color: '#d946ef', center: 300, radius: 48 }
];

export const INPUT_SPACES = [
  { id: 'rec709',   label: 'Rec.709' },
  { id: 'apple_log', label: 'Apple Log' },
  { id: 'slog3',    label: 'S-Log3' },
  { id: 'dlog_m',   label: 'DJI D-Log M' },
  { id: 'clog2',    label: 'C-Log2' },
  { id: 'clog3',    label: 'C-Log3' },
  { id: 'bmd_gen5', label: 'BMD Gen 5' },
  { id: 'vlog',     label: 'V-Log' },
  { id: 'flog2',    label: 'F-Log2' }
];

export const DEFAULT_PARAMS = {
  inputSpace: 'rec709',
  includeCST: true,     // Aplicar conversão Log -> Rec.709
  lutMix: 100,          // 0 a 100 (Intensidade do LUT)
  // Luz
  exposure: 0,          // -2.5 a +2.5 EV
  contrast: 0,          // -100 a +100
  hdr: 0,               // 0 a 100 (recuperação de céu e sombras)
  highlights: 0,        // -100 a +100
  shadows: 0,           // -100 a +100
  whites: 0,            // -100 a +100
  blacks: 0,            // -100 a +100
  // Cor
  temperature: 0,       // -100 a +100
  tint: 0,              // -100 a +100
  saturation: 0,        // -100 a +100
  vibrance: 0,          // -100 a +100
  // HSL por Cor (7 bandas: -100 a +100)
  hslHue: [0, 0, 0, 0, 0, 0, 0],
  hslSat: [0, 0, 0, 0, 0, 0, 0],
  hslLum: [0, 0, 0, 0, 0, 0, 0],
  // Rodas (Hue em graus 0..360, Amount 0..100)
  shadowHue: 210,
  shadowAmt: 0,
  midHue: 35,
  midAmt: 0,
  highHue: 40,
  highAmt: 0,
  // Filme / Curvas
  filmCurve: 0,         // 0 a 100
  rolloff: 25,          // 0 a 100 (suavização de realces no CST)
  fade: 0,              // 0 a 100 (preto fosco)
  curvePoints: [[0, 0], [1, 1]],
  curveR: [[0, 0], [1, 1]],
  curveG: [[0, 0], [1, 1]],
  curveB: [[0, 0], [1, 1]]
};

export const PRESETS = [
  {
    id: 'clean',
    name: 'Limpo',
    desc: 'Conversão neutra fiel',
    patch: {
      exposure: 0, contrast: 5, highlights: -10, shadows: 5, whites: 0, blacks: 0,
      temperature: 0, tint: 0, saturation: 5, vibrance: 10,
      shadowAmt: 0, midAmt: 0, highAmt: 0, filmCurve: 10, rolloff: 30, fade: 0
    }
  },
  {
    id: 'cinema_teal',
    name: 'Teal & Orange',
    desc: 'Contraste cinematográfico',
    patch: {
      exposure: 0.1, contrast: 18, highlights: -25, shadows: 10, whites: 5, blacks: -8,
      temperature: 8, tint: -4, saturation: 6, vibrance: 15,
      shadowHue: 198, shadowAmt: 28, midHue: 32, midAmt: 14, highHue: 38, highAmt: 18,
      filmCurve: 28, rolloff: 45, fade: 6
    }
  },
  {
    id: 'kodak_warm',
    name: 'Filme Quente',
    desc: 'Tons dourados e orgânicos',
    patch: {
      exposure: 0.15, contrast: 12, highlights: -18, shadows: 14, whites: -5, blacks: 4,
      temperature: 18, tint: 4, saturation: -4, vibrance: 16,
      shadowHue: 225, shadowAmt: 12, midHue: 38, midAmt: 20, highHue: 46, highAmt: 22,
      filmCurve: 22, rolloff: 50, fade: 14
    }
  },
  {
    id: 'moody_dark',
    name: 'Moody Dark',
    desc: 'Sombras densas e dessaturado',
    patch: {
      exposure: -0.25, contrast: 24, highlights: -30, shadows: -12, whites: -10, blacks: -15,
      temperature: -8, tint: -2, saturation: -18, vibrance: 8,
      shadowHue: 210, shadowAmt: 22, midHue: 195, midAmt: 10, highHue: 42, highAmt: 10,
      filmCurve: 35, rolloff: 40, fade: 18
    }
  },
  {
    id: 'vibrant_nat',
    name: 'Vibrante',
    desc: 'Cores vivas e nítidas',
    patch: {
      exposure: 0.1, contrast: 14, highlights: -12, shadows: 18, whites: 8, blacks: -4,
      temperature: 4, tint: 0, saturation: 18, vibrance: 24,
      shadowAmt: 0, midAmt: 0, highAmt: 0,
      filmCurve: 15, rolloff: 25, fade: 0
    }
  },
  {
    id: 'hdr_natural',
    name: 'HDR Natural',
    desc: 'Céu detalhado e sombras abertas',
    patch: {
      exposure: 0, contrast: 8, hdr: 55, highlights: -20, shadows: 18, whites: 0, blacks: -4,
      temperature: 2, tint: 0, saturation: 4, vibrance: 16,
      shadowAmt: 0, midAmt: 0, highAmt: 0,
      filmCurve: 12, rolloff: 35, fade: 0
    }
  }
];

// ============================================================================
// SHADERS GLSL (WebGL2)
// ============================================================================

export const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
in vec2 a_uv;
out vec2 v_uv;
void main() {
  v_uv = a_uv;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

export const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;
precision highp sampler3D;

in vec2 v_uv;
out vec4 outColor;

uniform sampler2D u_tex;
uniform sampler3D u_baseLut;
uniform int u_hasBaseLut;
uniform float u_baseLutSize;
uniform sampler2D u_curveTex;
uniform int u_hasCurve;
uniform float u_split;       // 0.0 a 1.0 (posição do divisor before/after)
uniform int u_showOriginal;  // 1 = mostra original puro
uniform int u_clipping;      // 1 = zebras de estouro (branco/preto)

uniform int u_inputSpace;    // 0..8 (ver INPUT_SPACES)
uniform int u_includeCST;    // 1 = aplica CST Log -> Rec709
uniform float u_lutMix;      // 0.0 a 1.0

uniform float u_exposure;
uniform float u_contrast;
uniform float u_hdr;
uniform float u_highlights;
uniform float u_shadows;
uniform float u_whites;
uniform float u_blacks;
uniform float u_temp;
uniform float u_tint;
uniform float u_saturation;
uniform float u_vibrance;
uniform float u_hslHue[7];
uniform float u_hslSat[7];
uniform float u_hslLum[7];
uniform float u_shadowHue;
uniform float u_shadowAmt;
uniform float u_midHue;
uniform float u_midAmt;
uniform float u_highHue;
uniform float u_highAmt;
uniform float u_filmCurve;
uniform float u_rolloff;
uniform float u_fade;

vec3 hueToRgbOffset(float hueDeg) {
  float h = mod(hueDeg, 360.0) / 60.0;
  float x = 1.0 - abs(mod(h, 2.0) - 1.0);
  vec3 c = vec3(0.0);
  if (h < 1.0) c = vec3(1.0, x, 0.0);
  else if (h < 2.0) c = vec3(x, 1.0, 0.0);
  else if (h < 3.0) c = vec3(0.0, 1.0, x);
  else if (h < 4.0) c = vec3(0.0, x, 1.0);
  else if (h < 5.0) c = vec3(x, 0.0, 1.0);
  else c = vec3(1.0, 0.0, x);
  // Centraliza em torno de cinza neutro (soma = 0) para não alterar luminância base
  float avg = (c.r + c.g + c.b) / 3.0;
  return c - vec3(avg);
}

// Apple Log -> Linear Rec.2020
float appleLogToLin(float p) {
  const float R0 = -0.05641088;
  const float Rt = 0.01;
  const float c = 47.28711236;
  const float beta = 0.00964052;
  const float gamma = 0.08550479;
  const float delta = 0.69336945;
  const float Pt = c * (Rt - R0) * (Rt - R0);
  if (p >= Pt) {
    return pow(2.0, (p - delta) / gamma) - beta;
  }
  return sqrt(max(p, 0.0) / c) + R0;
}

// S-Log3 -> Linear S-Gamut3.Cine
float slog3ToLin(float p) {
  float x = p * 1023.0;
  if (x >= 171.2102946929) {
    return pow(10.0, (x - 420.0) / 261.5) * 0.19 - 0.01;
  }
  return (x - 95.0) * 0.01125 / (171.2102946929 - 95.0);
}

vec3 rec2020ToRec709(vec3 c) {
  return vec3(
     1.6604910 * c.r - 0.5876411 * c.g - 0.0728499 * c.b,
    -0.1245505 * c.r + 1.1328999 * c.g - 0.0083494 * c.b,
    -0.0181508 * c.r - 0.1005789 * c.g + 1.1187297 * c.b
  );
}

vec3 sgamut3CineToRec709(vec3 c) {
  return vec3(
     1.6269474 * c.r - 0.5401385 * c.g - 0.0868089 * c.b,
    -0.1785155 * c.r + 1.4179409 * c.g - 0.2394254 * c.b,
     0.0444361 * c.r - 0.1959199 * c.g + 1.1514838 * c.b
  );
}

// DJI D-Log M (Osmo Pocket 3 / Action / Drones) -> Linear Rec.709
float dlogMToLin(float p) {
  float x = clamp(p, 0.0, 1.0);
  return (pow(10.0, (x - 0.584555) / 0.256663) - 0.0929) / 0.9071;
}

// Canon C-Log2 -> Linear Cinema Gamut
float clog2ToLin(float p) {
  float x = (p * 1023.0 - 95.0) / 870.0;
  if (x < 0.0) return -(pow(10.0, -x / 0.24136077) - 1.0) / 87.099375;
  return (pow(10.0, x / 0.24136077) - 1.0) / 87.099375;
}

// Canon C-Log3 -> Linear Cinema Gamut
float clog3ToLin(float p) {
  float x = (p * 1023.0 - 128.0) / 895.0;
  if (x < -0.014) return -(pow(10.0, (-x - 0.069886632) / 0.36726845) - 1.0) / 14.98325;
  if (x <= 0.014) return x * 0.197;
  return (pow(10.0, (x - 0.069886632) / 0.36726845) - 1.0) / 14.98325;
}

vec3 canonCinemaToRec709(vec3 c) {
  return vec3(
     1.4898131 * c.r - 0.2608959 * c.g - 0.2289172 * c.b,
    -0.0781475 * c.r + 1.1591642 * c.g - 0.0810167 * c.b,
     0.0040971 * c.r - 0.1302274 * c.g + 1.1261303 * c.b
  );
}

// Blackmagic Film Gen 5 -> Linear BMD Wide Gamut Gen 5
float bmdGen5ToLin(float p) {
  const float A = 0.08692876065491224;
  const float B = 0.005494072432257808;
  const float C = 0.5300133392291939;
  const float D = 8.283605932402494;
  const float E = 0.09246575342465753;
  const float LIN_CUT = 0.005;
  float logCut = D * LIN_CUT + E;
  if (p < logCut) return (p - E) / D;
  return exp((p - C) / A) - B;
}

vec3 bmdWideGen5ToRec709(vec3 c) {
  return vec3(
     1.5844618 * c.r - 0.4590903 * c.g - 0.1253715 * c.b,
    -0.0922354 * c.r + 1.2429589 * c.g - 0.1507235 * c.b,
    -0.0156603 * c.r - 0.1045791 * c.g + 1.1202394 * c.b
  );
}

// Panasonic V-Log -> Linear V-Gamut
float vlogToLin(float p) {
  const float cut = 0.181;
  if (p < cut) return (p - 0.125) / 5.6;
  return pow(10.0, (p - 0.598206) / 0.241514) - 0.00873;
}

vec3 vgamutToRec709(vec3 c) {
  return vec3(
     1.589012 * c.r - 0.313204 * c.g - 0.275808 * c.b,
    -0.093172 * c.r + 1.276918 * c.g - 0.183746 * c.b,
     0.015596 * c.r - 0.101134 * c.g + 1.085538 * c.b
  );
}

// Fujifilm F-Log2 -> Linear F-Gamut
float flog2ToLin(float p) {
  const float cut = 0.100686685370811;
  if (p < cut) return (p - 0.092864) / 8.799461;
  return (pow(10.0, (p - 0.384316) / 0.245281) - 0.064829) / 5.555556;
}

vec3 fgamutToRec709(vec3 c) {
  return vec3(
     1.430797 * c.r - 0.312594 * c.g - 0.118203 * c.b,
    -0.072462 * c.r + 1.258709 * c.g - 0.186247 * c.b,
     0.015388 * c.r - 0.123584 * c.g + 1.108196 * c.b
  );
}

// Compressão suave de gamut (traz cores Rec.2020/S-Gamut fora do Rec.709 sem clipar duro)
vec3 compressGamut(vec3 c) {
  float minC = min(c.r, min(c.g, c.b));
  if (minC >= 0.0) return c;
  float luma = max(dot(c, vec3(0.2126, 0.7152, 0.0722)), 0.0);
  float denom = max(luma - minC, 0.0001);
  float t = clamp(luma / denom, 0.0, 1.0);
  // Mistura suave para preservar saturação sem estourar matiz
  return max(mix(vec3(luma), c, mix(t, 1.0, 0.25)), vec3(0.0));
}

// Tone mapping filmic suave (para comprimir realces de Log > 1.0)
vec3 filmicToneMap(vec3 x, float rolloff) {
  x = max(x, vec3(0.0));
  // Mistura entre curva suave ACES-like e compressão de realces
  float k = mix(0.25, 1.35, rolloff);
  vec3 mapped = (x * (1.0 + x * k * 0.18)) / (x + 0.18 + x * k * 0.28);
  // Ajuste de ganho para cinza médio 0.18 -> ~0.42
  vec3 aces = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return mix(aces, mapped, rolloff * 0.45);
}

// HDR (Faixa Dinâmica: recupera céu/realces e abre sombras mantendo pretos ancorados)
vec3 applyHDR(vec3 c, float hdr) {
  if (hdr <= 0.001) return c;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float shadowW = pow(1.0 - luma, 2.4) * smoothstep(0.0, 0.08, luma + 0.02);
  float lift = 1.0 + hdr * 1.15 * shadowW;
  float highW = pow(luma, 1.8);
  float comp = 1.0 - hdr * 0.42 * highW;
  vec3 hdrC = clamp(c * lift * comp, 0.0, 1.0);
  vec3 midS = hdrC * hdrC * (3.0 - 2.0 * hdrC);
  hdrC = mix(hdrC, midS, hdr * 0.25);
  float hLuma = dot(hdrC, vec3(0.2126, 0.7152, 0.0722));
  hdrC = mix(vec3(hLuma), hdrC, 1.0 + hdr * 0.14);
  return clamp(hdrC, 0.0, 1.0);
}

vec3 rgb2hsl(vec3 c) {
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float l = 0.5 * (maxC + minC);
  float d = maxC - minC;
  if (d < 0.00001) return vec3(0.0, 0.0, l);
  float s = l > 0.5 ? d / max(2.0 - maxC - minC, 0.00001) : d / max(maxC + minC, 0.00001);
  float h = 0.0;
  if (maxC == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
  else if (maxC == c.g) h = (c.b - c.r) / d + 2.0;
  else h = (c.r - c.g) / d + 4.0;
  return vec3(h * 60.0, s, l);
}

float hue2rgbHelper(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hsl2rgb(vec3 hsl) {
  float h = hsl.x / 360.0;
  float s = hsl.y;
  float l = hsl.z;
  if (s < 0.00001) return vec3(l);
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(
    hue2rgbHelper(p, q, h + 1.0 / 3.0),
    hue2rgbHelper(p, q, h),
    hue2rgbHelper(p, q, h - 1.0 / 3.0)
  );
}

vec3 applyHSL(vec3 c) {
  vec3 hsl = rgb2hsl(c);
  if (hsl.y <= 0.002) return c;
  float chromaMask = smoothstep(0.0, 0.08, hsl.y);
  float centers[7] = float[7](0.0, 30.0, 60.0, 120.0, 180.0, 240.0, 300.0);
  float radii[7]   = float[7](32.0, 28.0, 32.0, 52.0, 42.0, 48.0, 48.0);
  float dH = 0.0;
  float dS = 0.0;
  float dL = 0.0;
  for (int i = 0; i < 7; i++) {
    float dist = abs(mod(hsl.x - centers[i] + 540.0, 360.0) - 180.0);
    float w = 1.0 - smoothstep(0.0, radii[i], dist);
    dH += w * u_hslHue[i] * 45.0;
    dS += w * u_hslSat[i];
    dL += w * u_hslLum[i];
  }
  if (abs(dH) + abs(dS) + abs(dL) < 0.0001) return c;
  hsl.x = mod(hsl.x + dH * chromaMask + 360.0, 360.0);
  hsl.y = clamp(hsl.y * max(0.0, 1.0 + dS * chromaMask), 0.0, 1.0);
  float lumRange = (1.0 - abs(2.0 * hsl.z - 1.0)) * hsl.y;
  hsl.z = clamp(hsl.z + dL * chromaMask * 0.35 * lumRange, 0.0, 1.0);
  return clamp(hsl2rgb(hsl), 0.0, 1.0);
}

vec3 applyGrade(vec3 rgb) {
  vec3 c = rgb;
  if (u_hasBaseLut == 1) {
    vec3 uv3 = (clamp(c, 0.0, 1.0) * (u_baseLutSize - 1.0) + 0.5) / u_baseLutSize;
    c = texture(u_baseLut, uv3).rgb;
  }
  bool isLog = (u_inputSpace != 0 && u_hasBaseLut == 0);

  if (isLog && u_includeCST == 1) {
    if (u_inputSpace == 1) {
      c = vec3(appleLogToLin(c.r), appleLogToLin(c.g), appleLogToLin(c.b));
      c = rec2020ToRec709(c);
    } else if (u_inputSpace == 2) {
      c = vec3(slog3ToLin(c.r), slog3ToLin(c.g), slog3ToLin(c.b));
      c = sgamut3CineToRec709(c);
    } else if (u_inputSpace == 3) {
      c = vec3(dlogMToLin(c.r), dlogMToLin(c.g), dlogMToLin(c.b));
      c = rec2020ToRec709(c);
    } else if (u_inputSpace == 4) {
      c = vec3(clog2ToLin(c.r), clog2ToLin(c.g), clog2ToLin(c.b));
      c = canonCinemaToRec709(c);
    } else if (u_inputSpace == 5) {
      c = vec3(clog3ToLin(c.r), clog3ToLin(c.g), clog3ToLin(c.b));
      c = canonCinemaToRec709(c);
    } else if (u_inputSpace == 6) {
      c = vec3(bmdGen5ToLin(c.r), bmdGen5ToLin(c.g), bmdGen5ToLin(c.b));
      c = bmdWideGen5ToRec709(c);
    } else if (u_inputSpace == 7) {
      c = vec3(vlogToLin(c.r), vlogToLin(c.g), vlogToLin(c.b));
      c = vgamutToRec709(c);
    } else {
      c = vec3(flog2ToLin(c.r), flog2ToLin(c.g), flog2ToLin(c.b));
      c = fgamutToRec709(c);
    }
    c = compressGamut(c);

    // Exposição em linear
    c *= pow(2.0, u_exposure);

    // Balanço de Branco em linear
    float t = u_temp * 0.35;
    float ti = u_tint * 0.30;
    c.r *= (1.0 + t);
    c.b *= (1.0 - t);
    c.g *= (1.0 - ti);
    c = max(c, vec3(0.0));

    // Tone Mapping + Gamma Rec.709
    c = filmicToneMap(c, u_rolloff);
    c = pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2));
  } else {
    // Modo Rec.709 ou Creative LUT puro
    c = clamp(c, 0.0, 1.0);
    // Exposição perceptual (via linearização aproximada)
    vec3 lin = pow(c, vec3(2.2));
    lin *= pow(2.0, u_exposure);
    float t = u_temp * 0.30;
    float ti = u_tint * 0.25;
    lin.r *= (1.0 + t);
    lin.b *= (1.0 - t);
    lin.g *= (1.0 - ti);
    lin = max(lin, vec3(0.0));
    if (u_rolloff > 0.01) {
      // Compressão suave de realces mesmo em Rec709
      vec3 soft = lin / (1.0 + lin * u_rolloff * 0.45) * (1.0 + u_rolloff * 0.45);
      lin = mix(lin, soft, u_rolloff * 0.5);
    }
    c = pow(clamp(lin, 0.0, 1.0), vec3(1.0 / 2.2));
  }

  // Pretos e Brancos
  float blk = u_blacks * 0.12;
  float wht = 1.0 + u_whites * 0.15;
  c = (c - blk) / max(wht - blk, 0.05);
  c = clamp(c, 0.0, 1.0);

  // HDR (Faixa Dinâmica)
  c = applyHDR(c, u_hdr);

  // Sombras e Realces por máscara de luminância
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float shadowMask = pow(1.0 - luma, 2.2);
  float highMask = pow(luma, 2.2);
  c += u_shadows * 0.35 * shadowMask * (0.3 + c);
  c += u_highlights * 0.35 * highMask * (1.3 - c);
  c = clamp(c, 0.0, 1.0);

  // Contraste (pivô 0.45)
  float ctr = 1.0 + u_contrast * 0.75;
  c = (c - 0.45) * ctr + 0.45;
  c = clamp(c, 0.0, 1.0);

  // Curva S Cinematográfica
  if (u_filmCurve > 0.001) {
    vec3 s = c * c * (3.0 - 2.0 * c);
    c = mix(c, s, u_filmCurve * 0.75);
  }

  // Curva Livre Master (.a) + R/G/B (.r, .g, .b)
  if (u_hasCurve == 1) {
    c = vec3(
      texture(u_curveTex, vec2((c.r * 255.0 + 0.5) / 256.0, 0.5)).a,
      texture(u_curveTex, vec2((c.g * 255.0 + 0.5) / 256.0, 0.5)).a,
      texture(u_curveTex, vec2((c.b * 255.0 + 0.5) / 256.0, 0.5)).a
    );
    c = vec3(
      texture(u_curveTex, vec2((c.r * 255.0 + 0.5) / 256.0, 0.5)).r,
      texture(u_curveTex, vec2((c.g * 255.0 + 0.5) / 256.0, 0.5)).g,
      texture(u_curveTex, vec2((c.b * 255.0 + 0.5) / 256.0, 0.5)).b
    );
  }

  // 3-Way Color Wheels (Sombras / Meios / Realces)
  luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float wS = pow(1.0 - luma, 2.0);
  float wH = pow(luma, 2.0);
  float wM = clamp(1.0 - wS - wH, 0.0, 1.0) * 1.5;

  if (u_shadowAmt > 0.001) {
    c += hueToRgbOffset(u_shadowHue) * (u_shadowAmt * 0.32 * wS);
  }
  if (u_midAmt > 0.001) {
    c += hueToRgbOffset(u_midHue) * (u_midAmt * 0.28 * wM);
  }
  if (u_highAmt > 0.001) {
    c += hueToRgbOffset(u_highHue) * (u_highAmt * 0.32 * wH);
  }
  c = clamp(c, 0.0, 1.0);

  // HSL por Cor (7 bandas)
  c = applyHSL(c);

  // Saturação e Vibração
  luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float satLevel = maxC - minC;
  float vibFactor = u_vibrance * (1.0 - satLevel);
  float totalSat = max(0.0, 1.0 + u_saturation + vibFactor);
  c = mix(vec3(luma), c, totalSat);
  c = clamp(c, 0.0, 1.0);

  // Fade (Preto Fosco)
  if (u_fade > 0.001) {
    float floorVal = u_fade * 0.14;
    c = c * (1.0 - floorVal) + vec3(floorVal);
  }

  return clamp(mix(rgb, c, u_lutMix), 0.0, 1.0);
}

void main() {
  vec4 texel = texture(u_tex, v_uv);
  if (u_showOriginal == 1 || v_uv.x < u_split) {
    outColor = vec4(texel.rgb, 1.0);
    return;
  }
  vec3 graded = applyGrade(texel.rgb);
  if (u_clipping == 1) {
    float maxV = max(graded.r, max(graded.g, graded.b));
    float minV = min(graded.r, min(graded.g, graded.b));
    float stripe = step(0.5, fract((v_uv.x + v_uv.y) * 40.0));
    if (maxV >= 0.992) {
      graded = mix(graded, vec3(0.95, 0.18, 0.18), 0.55 + 0.3 * stripe);
    } else if (minV <= 0.008) {
      graded = mix(graded, vec3(0.18, 0.45, 0.98), 0.55 + 0.3 * stripe);
    }
  }
  outColor = vec4(graded, 1.0);
}`;

// ============================================================================
// ESPELHO EXACT JS PARA EXPORTAÇÃO .CUBE
// ============================================================================

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hueToRgbOffsetJS(hueDeg) {
  let h = ((hueDeg % 360) + 360) % 360;
  h /= 60;
  const x = 1 - Math.abs((h % 2) - 1);
  let r = 0, g = 0, b = 0;
  if (h < 1) { r = 1; g = x; }
  else if (h < 2) { r = x; g = 1; }
  else if (h < 3) { g = 1; b = x; }
  else if (h < 4) { g = x; b = 1; }
  else if (h < 5) { r = x; b = 1; }
  else { r = 1; b = x; }
  const avg = (r + g + b) / 3;
  return [r - avg, g - avg, b - avg];
}

function appleLogToLinJS(p) {
  const R0 = -0.05641088;
  const Rt = 0.01;
  const c = 47.28711236;
  const beta = 0.00964052;
  const gamma = 0.08550479;
  const delta = 0.69336945;
  const Pt = c * (Rt - R0) * (Rt - R0);
  if (p >= Pt) {
    return Math.pow(2.0, (p - delta) / gamma) - beta;
  }
  return Math.sqrt(Math.max(p, 0.0) / c) + R0;
}

function slog3ToLinJS(p) {
  const x = p * 1023.0;
  if (x >= 171.2102946929) {
    return Math.pow(10.0, (x - 420.0) / 261.5) * 0.19 - 0.01;
  }
  return (x - 95.0) * 0.01125 / (171.2102946929 - 95.0);
}

function filmicToneMapChannel(x, rolloff) {
  x = Math.max(x, 0);
  const k = 0.25 + (1.35 - 0.25) * rolloff;
  const mapped = (x * (1.0 + x * k * 0.18)) / (x + 0.18 + x * k * 0.28);
  const aces = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  return aces + (mapped - aces) * (rolloff * 0.45);
}

function smoothstepJS(edge0, edge1, x) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function applyHDRJS(r, g, b, hdr) {
  if (hdr <= 0.001) return [r, g, b];
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const shadowW = Math.pow(1 - luma, 2.4) * smoothstepJS(0.0, 0.08, luma + 0.02);
  const lift = 1 + hdr * 1.15 * shadowW;
  const highW = Math.pow(luma, 1.8);
  const comp = 1 - hdr * 0.42 * highW;
  const mul = lift * comp;
  let hr = clamp01(r * mul);
  let hg = clamp01(g * mul);
  let hb = clamp01(b * mul);
  const m = hdr * 0.25;
  hr = hr + (hr * hr * (3 - 2 * hr) - hr) * m;
  hg = hg + (hg * hg * (3 - 2 * hg) - hg) * m;
  hb = hb + (hb * hb * (3 - 2 * hb) - hb) * m;
  const hLuma = 0.2126 * hr + 0.7152 * hg + 0.0722 * hb;
  const satM = 1 + hdr * 0.14;
  return [
    clamp01(hLuma + (hr - hLuma) * satM),
    clamp01(hLuma + (hg - hLuma) * satM),
    clamp01(hLuma + (hb - hLuma) * satM)
  ];
}

function hue2rgbHelperJS(p, q, t) {
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 0.5) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

function applyHSLJS(r, g, b, p) {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  let l = 0.5 * (maxC + minC);
  const d = maxC - minC;
  if (d < 0.00001) return [r, g, b];
  let s = l > 0.5 ? d / Math.max(2 - maxC - minC, 0.00001) : d / Math.max(maxC + minC, 0.00001);
  if (s <= 0.002) return [r, g, b];

  let h = 0;
  if (maxC === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (maxC === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  h *= 60;

  const chromaMask = smoothstepJS(0.0, 0.08, s);
  const hArr = p.hslHue || DEFAULT_PARAMS.hslHue;
  const sArr = p.hslSat || DEFAULT_PARAMS.hslSat;
  const lArr = p.hslLum || DEFAULT_PARAMS.hslLum;
  let dH = 0, dS = 0, dL = 0;
  for (let i = 0; i < 7; i++) {
    const band = HSL_BANDS[i];
    const dist = Math.abs((((h - band.center + 540) % 360 + 360) % 360) - 180);
    const w = 1 - smoothstepJS(0.0, band.radius, dist);
    dH += w * (hArr[i] / 100) * 45;
    dS += w * (sArr[i] / 100);
    dL += w * (lArr[i] / 100);
  }
  if (Math.abs(dH) + Math.abs(dS) + Math.abs(dL) < 0.0001) return [r, g, b];

  h = ((h + dH * chromaMask) % 360 + 360) % 360;
  s = clamp01(s * Math.max(0, 1 + dS * chromaMask));
  const lumRange = (1 - Math.abs(2 * l - 1)) * s;
  l = clamp01(l + dL * chromaMask * 0.35 * lumRange);

  if (s < 0.00001) return [l, l, l];
  const hn = h / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const pv = 2 * l - q;
  return [
    clamp01(hue2rgbHelperJS(pv, q, hn + 1 / 3)),
    clamp01(hue2rgbHelperJS(pv, q, hn)),
    clamp01(hue2rgbHelperJS(pv, q, hn - 1 / 3))
  ];
}

function compressGamutJS(r, g, b) {
  const minC = Math.min(r, g, b);
  if (minC >= 0) return [r, g, b];
  const luma = Math.max(0.2126 * r + 0.7152 * g + 0.0722 * b, 0);
  const denom = Math.max(luma - minC, 0.0001);
  const t = clamp01(luma / denom);
  const k = t + (1 - t) * 0.25;
  return [
    Math.max(0, luma + (r - luma) * k),
    Math.max(0, luma + (g - luma) * k),
    Math.max(0, luma + (b - luma) * k)
  ];
}

export function buildCurveLUT(points) {
  const pts = (Array.isArray(points) && points.length >= 2 ? points : [[0, 0], [1, 1]])
    .map(([x, y]) => [clamp01(x), clamp01(y)])
    .sort((a, b) => a[0] - b[0]);

  const isIdentity = pts.length === 2 &&
    Math.abs(pts[0][0]) < 0.002 && Math.abs(pts[0][1]) < 0.002 &&
    Math.abs(pts[1][0] - 1) < 0.002 && Math.abs(pts[1][1] - 1) < 0.002;

  const table = new Float32Array(256);
  const texData = new Uint8Array(256 * 4);

  if (isIdentity) {
    for (let i = 0; i < 256; i++) {
      const v = i / 255;
      table[i] = v;
      texData[i * 4] = i;
      texData[i * 4 + 1] = i;
      texData[i * 4 + 2] = i;
      texData[i * 4 + 3] = 255;
    }
    return { table, texData, isIdentity: true };
  }

  // Interpolação cúbica monótona (Fritsch-Carlson) para evitar overshoot
  const n = pts.length;
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const dys = new Array(n - 1);
  const dxs = new Array(n - 1);
  const ms = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dxs[i] = Math.max(xs[i + 1] - xs[i], 1e-5);
    dys[i] = ys[i + 1] - ys[i];
    ms[i] = dys[i] / dxs[i];
  }
  const c1s = [ms[0]];
  for (let i = 0; i < n - 2; i++) {
    const m = ms[i], mNext = ms[i + 1];
    if (m * mNext <= 0) {
      c1s.push(0);
    } else {
      const common = dxs[i] + dxs[i + 1];
      c1s.push((3 * common) / ((common + dxs[i + 1]) / m + (common + dxs[i]) / mNext));
    }
  }
  c1s.push(ms[n - 2]);

  const c2s = [], c3s = [];
  for (let i = 0; i < n - 1; i++) {
    const invDx = 1 / dxs[i];
    const common = c1s[i] + c1s[i + 1] - 2 * ms[i];
    c2s.push((ms[i] - c1s[i] - common) * invDx);
    c3s.push(common * invDx * invDx);
  }

  let seg = 0;
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let y;
    if (x <= xs[0]) {
      y = ys[0];
    } else if (x >= xs[n - 1]) {
      y = ys[n - 1];
    } else {
      while (seg < n - 2 && x > xs[seg + 1]) seg++;
      const diff = x - xs[seg];
      y = clamp01(ys[seg] + c1s[seg] * diff + c2s[seg] * diff * diff + c3s[seg] * diff * diff * diff);
    }
    table[i] = y;
    const byte = Math.round(y * 255);
    texData[i * 4] = byte;
    texData[i * 4 + 1] = byte;
    texData[i * 4 + 2] = byte;
    texData[i * 4 + 3] = 255;
  }

  return { table, texData, isIdentity: false };
}

export function buildCurveBundle(p) {
  const m = buildCurveLUT(p.curvePoints);
  const r = buildCurveLUT(p.curveR);
  const g = buildCurveLUT(p.curveG);
  const b = buildCurveLUT(p.curveB);
  const isIdentity = m.isIdentity && r.isIdentity && g.isIdentity && b.isIdentity;
  const texData = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    texData[i * 4] = r.texData[i * 4];
    texData[i * 4 + 1] = g.texData[i * 4];
    texData[i * 4 + 2] = b.texData[i * 4];
    texData[i * 4 + 3] = m.texData[i * 4];
  }
  return { m: m.table, r: r.table, g: g.table, b: b.table, texData, isIdentity };
}

function sampleCurve1D(table, x) {
  const pos = clamp01(x) * 255;
  const i0 = Math.floor(pos);
  const i1 = Math.min(i0 + 1, 255);
  const f = pos - i0;
  return table[i0] + (table[i1] - table[i0]) * f;
}

function dlogMToLinJS(p) {
  const x = clamp01(p);
  return (Math.pow(10.0, (x - 0.584555) / 0.256663) - 0.0929) / 0.9071;
}

function clog2ToLinJS(p) {
  const x = (p * 1023.0 - 95.0) / 870.0;
  if (x < 0) return -(Math.pow(10.0, -x / 0.24136077) - 1.0) / 87.099375;
  return (Math.pow(10.0, x / 0.24136077) - 1.0) / 87.099375;
}

function clog3ToLinJS(p) {
  const x = (p * 1023.0 - 128.0) / 895.0;
  if (x < -0.014) return -(Math.pow(10.0, (-x - 0.069886632) / 0.36726845) - 1.0) / 14.98325;
  if (x <= 0.014) return x * 0.197;
  return (Math.pow(10.0, (x - 0.069886632) / 0.36726845) - 1.0) / 14.98325;
}

function bmdGen5ToLinJS(p) {
  const A = 0.08692876065491224;
  const B = 0.005494072432257808;
  const C = 0.5300133392291939;
  const D = 8.283605932402494;
  const E = 0.09246575342465753;
  const logCut = D * 0.005 + E;
  if (p < logCut) return (p - E) / D;
  return Math.exp((p - C) / A) - B;
}

function vlogToLinJS(p) {
  if (p < 0.181) return (p - 0.125) / 5.6;
  return Math.pow(10.0, (p - 0.598206) / 0.241514) - 0.00873;
}

function flog2ToLinJS(p) {
  if (p < 0.100686685370811) return (p - 0.092864) / 8.799461;
  return (Math.pow(10.0, (p - 0.384316) / 0.245281) - 0.064829) / 5.555556;
}

export function getInputSpaceIndex(id) {
  const idx = INPUT_SPACES.findIndex((s) => s.id === id);
  return idx >= 0 ? idx : 0;
}

export function evaluateColorJS(rIn, gIn, bIn, p, baseLut = null, curveBundle = null) {
  let r = rIn, g = gIn, b = bIn;
  if (baseLut) {
    [r, g, b] = sampleCubeLUT(baseLut, r, g, b);
  }
  const inputIdx = getInputSpaceIndex(p.inputSpace);
  const isLog = inputIdx !== 0 && !baseLut;

  const exp = p.exposure;
  const ctr = p.contrast / 100;
  const hdr = (p.hdr || 0) / 100;
  const high = p.highlights / 100;
  const shad = p.shadows / 100;
  const wht = p.whites / 100;
  const blk = p.blacks / 100;
  const temp = p.temperature / 100;
  const tint = p.tint / 100;
  const sat = p.saturation / 100;
  const vib = p.vibrance / 100;
  const sAmt = p.shadowAmt / 100;
  const mAmt = p.midAmt / 100;
  const hAmt = p.highAmt / 100;
  const fCurve = p.filmCurve / 100;
  const roll = p.rolloff / 100;
  const fade = p.fade / 100;

  if (isLog && p.includeCST) {
    if (inputIdx === 1) {
      const r2 = appleLogToLinJS(r), g2 = appleLogToLinJS(g), b2 = appleLogToLinJS(b);
      r =  1.6604910 * r2 - 0.5876411 * g2 - 0.0728499 * b2;
      g = -0.1245505 * r2 + 1.1328999 * g2 - 0.0083494 * b2;
      b = -0.0181508 * r2 - 0.1005789 * g2 + 1.1187297 * b2;
    } else if (inputIdx === 2) {
      const r2 = slog3ToLinJS(r), g2 = slog3ToLinJS(g), b2 = slog3ToLinJS(b);
      r =  1.6269474 * r2 - 0.5401385 * g2 - 0.0868089 * b2;
      g = -0.1785155 * r2 + 1.4179409 * g2 - 0.2394254 * b2;
      b =  0.0444361 * r2 - 0.1959199 * g2 + 1.1514838 * b2;
    } else if (inputIdx === 3) {
      const r2 = dlogMToLinJS(r), g2 = dlogMToLinJS(g), b2 = dlogMToLinJS(b);
      r =  1.6604910 * r2 - 0.5876411 * g2 - 0.0728499 * b2;
      g = -0.1245505 * r2 + 1.1328999 * g2 - 0.0083494 * b2;
      b = -0.0181508 * r2 - 0.1005789 * g2 + 1.1187297 * b2;
    } else if (inputIdx === 4 || inputIdx === 5) {
      const fn = inputIdx === 4 ? clog2ToLinJS : clog3ToLinJS;
      const r2 = fn(r), g2 = fn(g), b2 = fn(b);
      r =  1.4898131 * r2 - 0.2608959 * g2 - 0.2289172 * b2;
      g = -0.0781475 * r2 + 1.1591642 * g2 - 0.0810167 * b2;
      b =  0.0040971 * r2 - 0.1302274 * g2 + 1.1261303 * b2;
    } else if (inputIdx === 6) {
      const r2 = bmdGen5ToLinJS(r), g2 = bmdGen5ToLinJS(g), b2 = bmdGen5ToLinJS(b);
      r =  1.5844618 * r2 - 0.4590903 * g2 - 0.1253715 * b2;
      g = -0.0922354 * r2 + 1.2429589 * g2 - 0.1507235 * b2;
      b = -0.0156603 * r2 - 0.1045791 * g2 + 1.1202394 * b2;
    } else if (inputIdx === 7) {
      const r2 = vlogToLinJS(r), g2 = vlogToLinJS(g), b2 = vlogToLinJS(b);
      r =  1.589012 * r2 - 0.313204 * g2 - 0.275808 * b2;
      g = -0.093172 * r2 + 1.276918 * g2 - 0.183746 * b2;
      b =  0.015596 * r2 - 0.101134 * g2 + 1.085538 * b2;
    } else {
      const r2 = flog2ToLinJS(r), g2 = flog2ToLinJS(g), b2 = flog2ToLinJS(b);
      r =  1.430797 * r2 - 0.312594 * g2 - 0.118203 * b2;
      g = -0.072462 * r2 + 1.258709 * g2 - 0.186247 * b2;
      b =  0.015388 * r2 - 0.123584 * g2 + 1.108196 * b2;
    }
    [r, g, b] = compressGamutJS(r, g, b);
    const expMul = Math.pow(2.0, exp);
    const t = temp * 0.35;
    const ti = tint * 0.30;
    r = Math.max(0, r * expMul * (1 + t));
    g = Math.max(0, g * expMul * (1 - ti));
    b = Math.max(0, b * expMul * (1 - t));

    r = Math.pow(clamp01(filmicToneMapChannel(r, roll)), 1 / 2.2);
    g = Math.pow(clamp01(filmicToneMapChannel(g, roll)), 1 / 2.2);
    b = Math.pow(clamp01(filmicToneMapChannel(b, roll)), 1 / 2.2);
  } else {
    r = clamp01(r); g = clamp01(g); b = clamp01(b);
    const expMul = Math.pow(2.0, exp);
    const t = temp * 0.30;
    const ti = tint * 0.25;
    let lr = Math.max(0, Math.pow(r, 2.2) * expMul * (1 + t));
    let lg = Math.max(0, Math.pow(g, 2.2) * expMul * (1 - ti));
    let lb = Math.max(0, Math.pow(b, 2.2) * expMul * (1 - t));

    if (roll > 0.01) {
      const k = roll * 0.45;
      const sr = lr / (1 + lr * k) * (1 + k);
      const sg = lg / (1 + lg * k) * (1 + k);
      const sb = lb / (1 + lb * k) * (1 + k);
      const w = roll * 0.5;
      lr = lr + (sr - lr) * w;
      lg = lg + (sg - lg) * w;
      lb = lb + (sb - lb) * w;
    }
    r = Math.pow(clamp01(lr), 1 / 2.2);
    g = Math.pow(clamp01(lg), 1 / 2.2);
    b = Math.pow(clamp01(lb), 1 / 2.2);
  }

  // Pretos e Brancos
  const blkV = blk * 0.12;
  const whtV = 1.0 + wht * 0.15;
  const denom = Math.max(whtV - blkV, 0.05);
  r = clamp01((r - blkV) / denom);
  g = clamp01((g - blkV) / denom);
  b = clamp01((b - blkV) / denom);

  // HDR (Faixa Dinâmica)
  [r, g, b] = applyHDRJS(r, g, b, hdr);

  // Sombras e Realces
  let luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const shadowMask = Math.pow(1 - luma, 2.2);
  const highMask = Math.pow(luma, 2.2);
  const r1 = clamp01(r + shad * 0.35 * shadowMask * (0.3 + r) + high * 0.35 * highMask * (1.3 - r));
  const g1 = clamp01(g + shad * 0.35 * shadowMask * (0.3 + g) + high * 0.35 * highMask * (1.3 - g));
  const b1 = clamp01(b + shad * 0.35 * shadowMask * (0.3 + b) + high * 0.35 * highMask * (1.3 - b));
  r = r1; g = g1; b = b1;

  // Contraste
  const ctrF = 1.0 + ctr * 0.75;
  r = clamp01((r - 0.45) * ctrF + 0.45);
  g = clamp01((g - 0.45) * ctrF + 0.45);
  b = clamp01((b - 0.45) * ctrF + 0.45);

  // Curva S
  if (fCurve > 0.001) {
    const k = fCurve * 0.75;
    r = r + (r * r * (3 - 2 * r) - r) * k;
    g = g + (g * g * (3 - 2 * g) - g) * k;
    b = b + (b * b * (3 - 2 * b) - b) * k;
  }

  // Curva Livre (Master + R/G/B)
  if (curveBundle && !curveBundle.isIdentity) {
    r = sampleCurve1D(curveBundle.m, r);
    g = sampleCurve1D(curveBundle.m, g);
    b = sampleCurve1D(curveBundle.m, b);
    r = sampleCurve1D(curveBundle.r, r);
    g = sampleCurve1D(curveBundle.g, g);
    b = sampleCurve1D(curveBundle.b, b);
  }

  // 3-Way Color Wheels
  luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const wS = Math.pow(1 - luma, 2.0);
  const wH = Math.pow(luma, 2.0);
  const wM = clamp01(1 - wS - wH) * 1.5;

  if (sAmt > 0.001) {
    const o = hueToRgbOffsetJS(p.shadowHue);
    const f = sAmt * 0.32 * wS;
    r += o[0] * f; g += o[1] * f; b += o[2] * f;
  }
  if (mAmt > 0.001) {
    const o = hueToRgbOffsetJS(p.midHue);
    const f = mAmt * 0.28 * wM;
    r += o[0] * f; g += o[1] * f; b += o[2] * f;
  }
  if (hAmt > 0.001) {
    const o = hueToRgbOffsetJS(p.highHue);
    const f = hAmt * 0.32 * wH;
    r += o[0] * f; g += o[1] * f; b += o[2] * f;
  }
  r = clamp01(r); g = clamp01(g); b = clamp01(b);

  // HSL por Cor (7 bandas)
  [r, g, b] = applyHSLJS(r, g, b, p);

  // Saturação e Vibração
  luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const vibFactor = vib * (1 - (maxC - minC));
  const totalSat = Math.max(0, 1 + sat + vibFactor);
  r = clamp01(luma + (r - luma) * totalSat);
  g = clamp01(luma + (g - luma) * totalSat);
  b = clamp01(luma + (b - luma) * totalSat);

  // Fade
  if (fade > 0.001) {
    const floorVal = fade * 0.14;
    r = r * (1 - floorVal) + floorVal;
    g = g * (1 - floorVal) + floorVal;
    b = b * (1 - floorVal) + floorVal;
  }

  const mix = clamp01((p.lutMix ?? 100) / 100);
  return [
    clamp01(rIn + (r - rIn) * mix),
    clamp01(gIn + (g - gIn) * mix),
    clamp01(bIn + (b - bIn) * mix)
  ];
}

/**
 * Gera o conteúdo de um arquivo .cube padrão Adobe/Iridas 3D LUT.
 * Ordem padrão: R varia mais rápido, depois G, depois B.
 */
export function generateCubeLUT(params, size = 33, title = 'LUT_Studio_Custom', baseLut = null) {
  const safeTitle = (title || 'LUT_Studio_Custom').replace(/["\r\n]/g, '_');
  const curveBundle = buildCurveBundle(params);
  const lines = [
    `# Created by LUT Studio Mobile v1.1.0`,
    `# Input Space: ${params.inputSpace} | CST: ${params.includeCST ? 'ON' : 'OFF'}${baseLut ? ` | Base: ${baseLut.title}` : ''}`,
    ...(baseLut ? [] : [`# LUT_STUDIO_STATE ${JSON.stringify(params)}`]),
    `TITLE "${safeTitle}"`,
    `LUT_3D_SIZE ${size}`,
    `DOMAIN_MIN 0.0 0.0 0.0`,
    `DOMAIN_MAX 1.0 1.0 1.0`,
    ''
  ];

  const denom = size - 1;
  for (let bIdx = 0; bIdx < size; bIdx++) {
    const b = bIdx / denom;
    for (let gIdx = 0; gIdx < size; gIdx++) {
      const g = gIdx / denom;
      for (let rIdx = 0; rIdx < size; rIdx++) {
        const r = rIdx / denom;
        const [ro, go, bo] = evaluateColorJS(r, g, b, params, baseLut, curveBundle);
        lines.push(`${ro.toFixed(6)} ${go.toFixed(6)} ${bo.toFixed(6)}`);
      }
    }
  }
  return lines.join('\n');
}

// ============================================================================
// PARSER, AMOSTRADOR TRILINEAR E ANALISADOR DE ARQUIVOS .CUBE
// ============================================================================

export function parseCubeLUT(text) {
  const lines = text.split(/\r?\n/);
  let title = 'LUT Importado';
  let size = 0;
  let domainMin = [0, 0, 0];
  let domainMax = [1, 1, 1];
  let savedState = null;
  const values = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (line.startsWith('#')) {
      if (line.startsWith('# LUT_STUDIO_STATE ')) {
        try {
          savedState = JSON.parse(line.slice('# LUT_STUDIO_STATE '.length));
        } catch {
          savedState = null;
        }
      }
      continue;
    }
    if (line.startsWith('TITLE')) {
      const m = line.match(/TITLE\s+"?([^"]+)"?/i);
      if (m) title = m[1].trim();
      continue;
    }
    if (line.startsWith('LUT_3D_SIZE')) {
      size = parseInt(line.split(/\s+/)[1], 10) || 0;
      continue;
    }
    if (line.startsWith('LUT_1D_SIZE')) {
      throw new Error('LUTs 1D não são suportados; use um 3D LUT (.cube).');
    }
    if (line.startsWith('DOMAIN_MIN')) {
      const p = line.split(/\s+/).slice(1).map(Number);
      if (p.length === 3 && p.every(Number.isFinite)) domainMin = p;
      continue;
    }
    if (line.startsWith('DOMAIN_MAX')) {
      const p = line.split(/\s+/).slice(1).map(Number);
      if (p.length === 3 && p.every(Number.isFinite)) domainMax = p;
      continue;
    }
    const parts = line.split(/\s+/);
    if (parts.length >= 3) {
      const r = parseFloat(parts[0]);
      const g = parseFloat(parts[1]);
      const b = parseFloat(parts[2]);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        values.push(r, g, b);
      }
    }
  }

  if (!size) {
    const cbrt = Math.round(Math.cbrt(values.length / 3));
    if (cbrt * cbrt * cbrt * 3 === values.length) size = cbrt;
  }
  const expected = size * size * size * 3;
  if (!size || values.length < expected) {
    throw new Error('Arquivo .cube inválido ou incompleto.');
  }

  const data = new Float32Array(expected);
  const texData = new Uint8Array(size * size * size * 4);
  for (let i = 0, j = 0; i < expected; i += 3, j += 4) {
    const r = clamp01(values[i]);
    const g = clamp01(values[i + 1]);
    const b = clamp01(values[i + 2]);
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
    texData[j] = Math.round(r * 255);
    texData[j + 1] = Math.round(g * 255);
    texData[j + 2] = Math.round(b * 255);
    texData[j + 3] = 255;
  }

  return { title, size, domainMin, domainMax, data, texData, savedState };
}

export function sampleCubeLUT(lut, rIn, gIn, bIn) {
  const n = lut.size;
  const maxIdx = n - 1;
  const rn = clamp01((rIn - lut.domainMin[0]) / Math.max(lut.domainMax[0] - lut.domainMin[0], 1e-5)) * maxIdx;
  const gn = clamp01((gIn - lut.domainMin[1]) / Math.max(lut.domainMax[1] - lut.domainMin[1], 1e-5)) * maxIdx;
  const bn = clamp01((bIn - lut.domainMin[2]) / Math.max(lut.domainMax[2] - lut.domainMin[2], 1e-5)) * maxIdx;

  const r0 = Math.floor(rn), r1 = Math.min(r0 + 1, maxIdx), fr = rn - r0;
  const g0 = Math.floor(gn), g1 = Math.min(g0 + 1, maxIdx), fg = gn - g0;
  const b0 = Math.floor(bn), b1 = Math.min(b0 + 1, maxIdx), fb = bn - b0;

  const d = lut.data;
  const get = (ri, gi, bi) => {
    const idx = (bi * n * n + gi * n + ri) * 3;
    return [d[idx], d[idx + 1], d[idx + 2]];
  };

  const c000 = get(r0, g0, b0), c100 = get(r1, g0, b0);
  const c010 = get(r0, g1, b0), c110 = get(r1, g1, b0);
  const c001 = get(r0, g0, b1), c101 = get(r1, g0, b1);
  const c011 = get(r0, g1, b1), c111 = get(r1, g1, b1);

  const out = [0, 0, 0];
  for (let k = 0; k < 3; k++) {
    const c00 = c000[k] + (c100[k] - c000[k]) * fr;
    const c10 = c010[k] + (c110[k] - c010[k]) * fr;
    const c01 = c001[k] + (c101[k] - c001[k]) * fr;
    const c11 = c011[k] + (c111[k] - c011[k]) * fr;
    const c0 = c00 + (c10 - c00) * fg;
    const c1 = c01 + (c11 - c01) * fg;
    out[k] = clamp01(c0 + (c1 - c0) * fb);
  }
  return out;
}

function rgbToHslSimple(r, g, b) {
  const maxC = Math.max(r, g, b), minC = Math.min(r, g, b);
  const l = 0.5 * (maxC + minC);
  const d = maxC - minC;
  if (d < 1e-5) return [0, 0, l];
  const s = l > 0.5 ? d / Math.max(2 - maxC - minC, 1e-5) : d / Math.max(maxC + minC, 1e-5);
  let h = 0;
  if (maxC === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (maxC === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

export function analyzeCubeLUT(lut) {
  const luma = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const g0 = sampleCubeLUT(lut, 0, 0, 0);
  const g12 = sampleCubeLUT(lut, 0.125, 0.125, 0.125);
  const g25 = sampleCubeLUT(lut, 0.25, 0.25, 0.25);
  const g50 = sampleCubeLUT(lut, 0.5, 0.5, 0.5);
  const g75 = sampleCubeLUT(lut, 0.75, 0.75, 0.75);
  const g87 = sampleCubeLUT(lut, 0.875, 0.875, 0.875);
  const g100 = sampleCubeLUT(lut, 1, 1, 1);

  const l0 = luma(g0), l12 = luma(g12), l25 = luma(g25), l50 = luma(g50);
  const l75 = luma(g75), l87 = luma(g87), l100 = luma(g100);

  const titleLow = (lut.title || '').toLowerCase();
  const isLogTo709 = (l12 < 0.025 && l50 > 0.45) || /apple\s*log|slog|log\s*to\s*709|rec\.?709/i.test(titleLow);
  const detectedInputSpace = /apple\s*log/i.test(titleLow) ? 'apple_log' : /slog/i.test(titleLow) ? 'slog3' : (isLogTo709 ? 'apple_log' : 'rec709');

  const clampR = (v, min, max) => Math.round(Math.max(min, Math.min(max, v)));
  const fade = l0 > 0.012 ? clampR((l0 / 0.14) * 100, 0, 100) : 0;
  const blacks = clampR(((l12 - 0.125) * 280), -100, 100);
  const whites = clampR(((l100 - 1.0) * 300), -100, 100);
  const exposure = Number(Math.max(-2.5, Math.min(2.5, (l50 - 0.5) * 1.6)).toFixed(2));
  const slope = (l75 - l25) / 0.5;
  const contrast = clampR((slope - 1.0) * 65, -100, 100);
  const shadows = clampR((l25 - 0.25) * 180, -100, 100);
  const highlights = clampR((l75 - 0.75) * 140, -100, 100);
  const hdr = (l87 < 0.94 && l50 > 0.48) ? clampR((0.96 - l87) * 400 + Math.max(0, l50 - 0.5) * 150, 0, 100) : 0;

  const temperature = clampR((g50[0] - g50[2]) * 250, -100, 100);
  const tint = clampR(((g50[0] + g50[2]) * 0.5 - g50[1]) * 250, -100, 100);

  const hslHue = [0, 0, 0, 0, 0, 0, 0];
  const hslSat = [0, 0, 0, 0, 0, 0, 0];
  const hslLum = [0, 0, 0, 0, 0, 0, 0];

  const bandProbes = [
    [0.75, 0.35, 0.35], // Red
    [0.75, 0.53, 0.35], // Orange/Skin
    [0.75, 0.75, 0.35], // Yellow
    [0.35, 0.75, 0.35], // Green
    [0.35, 0.75, 0.75], // Cyan
    [0.35, 0.35, 0.75], // Blue
    [0.75, 0.35, 0.75]  // Magenta
  ];

  let satSum = 0;
  bandProbes.forEach(([ri, gi, bi], i) => {
    const [hIn, sIn, lIn] = rgbToHslSimple(ri, gi, bi);
    const [ro, go, bo] = sampleCubeLUT(lut, ri, gi, bi);
    const [hOut, sOut, lOut] = rgbToHslSimple(ro, go, bo);
    let dH = ((hOut - hIn + 540) % 360) - 180;
    hslHue[i] = clampR((dH / 45) * 100, -100, 100);
    const sRatio = sIn > 0.01 ? (sOut / sIn - 1) : 0;
    satSum += sRatio;
    hslSat[i] = clampR(sRatio * 100, -100, 100);
    hslLum[i] = clampR((lOut - lIn) * 200, -100, 100);
  });

  const saturation = clampR((satSum / bandProbes.length) * 60, -100, 100);

  const tags = [];
  if (isLogTo709) tags.push(`Conversão ${detectedInputSpace === 'slog3' ? 'S-Log3' : 'Apple Log'}→709`);
  if (Math.abs(contrast) >= 5) tags.push(`Contraste ${contrast > 0 ? '+' : ''}${contrast}`);
  if (Math.abs(blacks) >= 5) tags.push(`Pretos ${blacks > 0 ? '+' : ''}${blacks}`);
  if (hdr >= 10) tags.push(`HDR +${hdr}`);
  if (Math.abs(highlights) >= 5) tags.push(`Realces ${highlights > 0 ? '+' : ''}${highlights}`);
  if (Math.abs(saturation) >= 5) tags.push(`Saturação ${saturation > 0 ? '+' : ''}${saturation}`);
  if (Math.abs(hslSat[1]) >= 10 || Math.abs(hslHue[1]) >= 6) {
    tags.push(`Pele/Laranja H:${hslHue[1] > 0 ? '+' : ''}${hslHue[1]} S:${hslSat[1] > 0 ? '+' : ''}${hslSat[1]}`);
  }
  if (fade >= 5) tags.push(`Fade +${fade}`);

  return {
    title: lut.title,
    size: lut.size,
    isLogTo709,
    detectedInputSpace,
    tags,
    patch: {
      exposure,
      contrast,
      hdr,
      highlights,
      shadows,
      whites,
      blacks,
      temperature,
      tint,
      saturation,
      fade,
      hslHue,
      hslSat,
      hslLum
    }
  };
}
