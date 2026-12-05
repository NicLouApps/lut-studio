import {
  DEFAULT_PARAMS,
  INPUT_SPACES,
  HSL_BANDS,
  PRESETS,
  VERTEX_SHADER_SRC,
  FRAGMENT_SHADER_SRC,
  generateCubeLUT,
  parseCubeLUT,
  analyzeCubeLUT,
  buildCurveBundle,
  getInputSpaceIndex
} from './color-engine.js';

function cloneParams(patch = {}) {
  return {
    ...DEFAULT_PARAMS,
    ...patch,
    hslHue: [...(patch.hslHue || DEFAULT_PARAMS.hslHue)],
    hslSat: [...(patch.hslSat || DEFAULT_PARAMS.hslSat)],
    hslLum: [...(patch.hslLum || DEFAULT_PARAMS.hslLum)],
    curvePoints: (patch.curvePoints || DEFAULT_PARAMS.curvePoints).map(([x, y]) => [x, y]),
    curveR: (patch.curveR || DEFAULT_PARAMS.curveR).map(([x, y]) => [x, y]),
    curveG: (patch.curveG || DEFAULT_PARAMS.curveG).map(([x, y]) => [x, y]),
    curveB: (patch.curveB || DEFAULT_PARAMS.curveB).map(([x, y]) => [x, y])
  };
}

const state = {
  params: cloneParams(),
  activePreset: 'clean',
  selectedHslBand: 1,
  activeCurveChannel: 'm',
  baseLut: null,
  baseLutAnalysis: null,
  mediaType: 'chart',
  splitEnabled: false,
  splitPos: 0.5,
  showOriginal: false,
  scopeEnabled: false,
  clippingEnabled: false,
  lutSize: 33
};

// Elementos DOM
const canvas = document.getElementById('glCanvas');
const viewportWrap = document.getElementById('viewportWrap');
const refVideo = document.getElementById('refVideo');
const mediaInput = document.getElementById('mediaInput');
const cubeInput = document.getElementById('cubeInput');
const importedLutCard = document.getElementById('importedLutCard');
const importedLutTitle = document.getElementById('importedLutTitle');
const importedLutMeta = document.getElementById('importedLutMeta');
const importedLutTags = document.getElementById('importedLutTags');
const btnRemoveBaseLut = document.getElementById('btnRemoveBaseLut');
const btnApplyLutToSliders = document.getElementById('btnApplyLutToSliders');
const curveCanvas = document.getElementById('curveCanvas');
const btnResetCurve = document.getElementById('btnResetCurve');
const btnRemoveCurvePt = document.getElementById('btnRemoveCurvePt');
const emptyPrompt = document.getElementById('emptyPrompt');
const mediaNotice = document.getElementById('mediaNotice');
const mediaNoticeText = document.getElementById('mediaNoticeText');
const btnCloseNotice = document.getElementById('btnCloseNotice');
const mediaPickBar = document.getElementById('mediaPickBar');
const videoBar = document.getElementById('videoBar');
const categoryGrid = document.getElementById('categoryGrid');
const detailPanel = document.getElementById('detailPanel');
const btnBackToGrid = document.getElementById('btnBackToGrid');
const btnPlayPause = document.getElementById('btnPlayPause');
const iconPlay = document.getElementById('iconPlay');
const iconPause = document.getElementById('iconPause');
const videoSeek = document.getElementById('videoSeek');
const videoTime = document.getElementById('videoTime');
const btnCST = document.getElementById('btnCST');
const btnCompareHold = document.getElementById('btnCompareHold');
const btnSplitToggle = document.getElementById('btnSplitToggle');
const btnScopeToggle = document.getElementById('btnScopeToggle');
const btnClippingToggle = document.getElementById('btnClippingToggle');
const histogramBox = document.getElementById('histogramBox');
const histogramCanvas = document.getElementById('histogramCanvas');
const splitOverlay = document.getElementById('splitOverlay');
const btnResetAll = document.getElementById('btnResetAll');

const exportModal = document.getElementById('exportModal');
const modalBackdrop = document.getElementById('modalBackdrop');
const btnOpenExport = document.getElementById('btnOpenExport');
const btnCloseExport = document.getElementById('btnCloseExport');
const lutNameInput = document.getElementById('lutName');
const exportSummary = document.getElementById('exportSummary');
const btnDownloadCube = document.getElementById('btnDownloadCube');
const btnShareCube = document.getElementById('btnShareCube');

let gl = null;
let program = null;
let tex = null;
let baseLutTex = null;
let curveTex = null;
let currentCurveLut = buildCurveBundle(DEFAULT_PARAMS);
let scopeSampleCanvas = null;
let uniforms = {};
let chartCanvas = null;
let currentImage = null;
let rafId = null;

// ============================================================================
// WEBGL2 SETUP
// ============================================================================

function compileShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('Shader error:', gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}

function initWebGL() {
  gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false });
  if (!gl) {
    alert('Seu navegador não suporta WebGL2.');
    return;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vs || !fs) {
    showMediaNotice('Erro ao compilar shader WebGL2.');
    return;
  }
  program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Program link error:', gl.getProgramInfoLog(program));
    showMediaNotice('Erro ao iniciar motor WebGL2.');
    return;
  }
  gl.useProgram(program);

  // Quad cobrindo a tela toda (UV invertido no Y para vídeo/imagem)
  const verts = new Float32Array([
    -1, -1, 0, 1,
     1, -1, 1, 1,
    -1,  1, 0, 0,
     1,  1, 1, 0
  ]);
  const vbo = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, 'a_pos');
  const aUv = gl.getAttribLocation(program, 'a_uv');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 16, 0);
  gl.enableVertexAttribArray(aUv);
  gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 16, 8);

  tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  baseLutTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_3D, baseLutTex);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  // Placeholder 1x1x1 para evitar warning de sampler3D vazio
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

  curveTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, curveTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, currentCurveLut.texData);

  const uNames = [
    'u_tex', 'u_baseLut', 'u_hasBaseLut', 'u_baseLutSize',
    'u_curveTex', 'u_hasCurve',
    'u_split', 'u_showOriginal', 'u_clipping', 'u_inputSpace', 'u_includeCST', 'u_lutMix',
    'u_exposure', 'u_contrast', 'u_hdr', 'u_highlights', 'u_shadows', 'u_whites', 'u_blacks',
    'u_temp', 'u_tint', 'u_saturation', 'u_vibrance',
    'u_hslHue', 'u_hslSat', 'u_hslLum',
    'u_shadowHue', 'u_shadowAmt', 'u_midHue', 'u_midAmt', 'u_highHue', 'u_highAmt',
    'u_filmCurve', 'u_rolloff', 'u_fade'
  ];
  for (const name of uNames) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
}

function createReferenceChart() {
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 540;
  const ctx = c.getContext('2d');

  // Fundo escuro neutro
  ctx.fillStyle = '#181a1f';
  ctx.fillRect(0, 0, c.width, c.height);

  // Gradiente de céu/paisagem simulada na metade superior
  const sky = ctx.createLinearGradient(0, 0, c.width, 280);
  sky.addColorStop(0, '#1e3a5f');
  sky.addColorStop(0.5, '#4b86b4');
  sky.addColorStop(1, '#e89b6b');
  ctx.fillStyle = sky;
  ctx.fillRect(40, 32, 880, 170);

  // Tons de pele simulados (círculos)
  const skins = ['#f3cfb6', '#dfa985', '#b97d56', '#7b4b2e'];
  skins.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(130 + i * 95, 117, 36, 0, Math.PI * 2);
    ctx.fill();
  });

  // Patches ColorChecker básicos
  const patches = [
    '#735244', '#c29682', '#627a9d', '#576c43', '#8580b1', '#67bdaa',
    '#d67e2c', '#505ba6', '#c15a63', '#5e3c6c', '#9dbc40', '#e0a32e',
    '#383d96', '#469449', '#af363c', '#e7c71f', '#bb5695', '#0885a1'
  ];
  const pw = 880 / 6;
  const ph = 64;
  patches.forEach((col, idx) => {
    const colIdx = idx % 6;
    const rowIdx = Math.floor(idx / 6);
    ctx.fillStyle = col;
    ctx.fillRect(40 + colIdx * pw + 3, 224 + rowIdx * (ph + 6), pw - 6, ph);
  });

  // Rampa de luminância (0% -> 100%)
  const lumaGrad = ctx.createLinearGradient(40, 0, 920, 0);
  lumaGrad.addColorStop(0, '#000000');
  lumaGrad.addColorStop(0.5, '#808080');
  lumaGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = lumaGrad;
  ctx.fillRect(40, 444, 880, 56);

  return c;
}

function getSourceElement() {
  if (state.mediaType === 'video' && refVideo.readyState >= 2) return refVideo;
  if (state.mediaType === 'image' && currentImage) return currentImage;
  if (!chartCanvas) chartCanvas = createReferenceChart();
  return chartCanvas;
}

function resizeCanvasToSource(src) {
  const w = src.videoWidth || src.naturalWidth || src.width || 960;
  const h = src.videoHeight || src.naturalHeight || src.height || 540;
  // Limita resolução interna do canvas para performance fluida no celular
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(w, h));
  const tw = Math.max(2, Math.round(w * scale));
  const th = Math.max(2, Math.round(h * scale));
  if (canvas.width !== tw || canvas.height !== th) {
    canvas.width = tw;
    canvas.height = th;
  }
}

function renderFrame() {
  if (!gl || !program) return;
  const src = getSourceElement();
  resizeCanvasToSource(src);

  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);

  const p = state.params;
  const inputIdx = getInputSpaceIndex(p.inputSpace);

  gl.uniform1i(uniforms.u_tex, 0);
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_3D, baseLutTex);
  gl.uniform1i(uniforms.u_baseLut, 1);
  gl.uniform1i(uniforms.u_hasBaseLut, state.baseLut ? 1 : 0);
  gl.uniform1f(uniforms.u_baseLutSize, state.baseLut ? state.baseLut.size : 1.0);
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, curveTex);
  gl.uniform1i(uniforms.u_curveTex, 2);
  gl.uniform1i(uniforms.u_hasCurve, currentCurveLut.isIdentity ? 0 : 1);
  gl.uniform1f(uniforms.u_split, state.splitEnabled ? state.splitPos : 0.0);
  gl.uniform1i(uniforms.u_showOriginal, state.showOriginal ? 1 : 0);
  gl.uniform1i(uniforms.u_clipping, state.clippingEnabled ? 1 : 0);
  gl.uniform1i(uniforms.u_inputSpace, inputIdx);
  gl.uniform1i(uniforms.u_includeCST, p.includeCST ? 1 : 0);
  gl.uniform1f(uniforms.u_lutMix, (p.lutMix ?? 100) / 100);

  gl.uniform1f(uniforms.u_exposure, p.exposure);
  gl.uniform1f(uniforms.u_contrast, p.contrast / 100);
  gl.uniform1f(uniforms.u_hdr, (p.hdr || 0) / 100);
  gl.uniform1f(uniforms.u_highlights, p.highlights / 100);
  gl.uniform1f(uniforms.u_shadows, p.shadows / 100);
  gl.uniform1f(uniforms.u_whites, p.whites / 100);
  gl.uniform1f(uniforms.u_blacks, p.blacks / 100);
  gl.uniform1f(uniforms.u_temp, p.temperature / 100);
  gl.uniform1f(uniforms.u_tint, p.tint / 100);
  gl.uniform1f(uniforms.u_saturation, p.saturation / 100);
  gl.uniform1f(uniforms.u_vibrance, p.vibrance / 100);
  gl.uniform1fv(uniforms.u_hslHue, new Float32Array(p.hslHue.map((v) => v / 100)));
  gl.uniform1fv(uniforms.u_hslSat, new Float32Array(p.hslSat.map((v) => v / 100)));
  gl.uniform1fv(uniforms.u_hslLum, new Float32Array(p.hslLum.map((v) => v / 100)));
  gl.uniform1f(uniforms.u_shadowHue, p.shadowHue);
  gl.uniform1f(uniforms.u_shadowAmt, p.shadowAmt / 100);
  gl.uniform1f(uniforms.u_midHue, p.midHue);
  gl.uniform1f(uniforms.u_midAmt, p.midAmt / 100);
  gl.uniform1f(uniforms.u_highHue, p.highHue);
  gl.uniform1f(uniforms.u_highAmt, p.highAmt / 100);
  gl.uniform1f(uniforms.u_filmCurve, p.filmCurve / 100);
  gl.uniform1f(uniforms.u_rolloff, p.rolloff / 100);
  gl.uniform1f(uniforms.u_fade, p.fade / 100);

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (state.scopeEnabled) updateHistogram();
}

function updateHistogram() {
  if (!histogramCanvas) return;
  if (!scopeSampleCanvas) {
    scopeSampleCanvas = document.createElement('canvas');
    scopeSampleCanvas.width = 96;
    scopeSampleCanvas.height = 54;
  }
  const sCtx = scopeSampleCanvas.getContext('2d', { willReadFrequently: true });
  sCtx.drawImage(canvas, 0, 0, 96, 54);
  const data = sCtx.getImageData(0, 0, 96, 54).data;

  const bins = 64;
  const rH = new Uint32Array(bins);
  const gH = new Uint32Array(bins);
  const bH = new Uint32Array(bins);
  for (let i = 0; i < data.length; i += 4) {
    rH[data[i] >> 2]++;
    gH[data[i + 1] >> 2]++;
    bH[data[i + 2] >> 2]++;
  }
  let maxVal = 1;
  for (let i = 1; i < bins - 1; i++) {
    if (rH[i] > maxVal) maxVal = rH[i];
    if (gH[i] > maxVal) maxVal = gH[i];
    if (bH[i] > maxVal) maxVal = bH[i];
  }

  const ctx = histogramCanvas.getContext('2d');
  const w = histogramCanvas.width;
  const h = histogramCanvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';

  const drawChannel = (arr, color) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < bins; i++) {
      const x = (i / (bins - 1)) * w;
      const y = h - Math.min(1, arr[i] / maxVal) * (h - 4);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };

  drawChannel(rH, 'rgba(239, 68, 68, 0.55)');
  drawChannel(gH, 'rgba(34, 197, 94, 0.55)');
  drawChannel(bH, 'rgba(59, 130, 246, 0.55)');
  ctx.globalCompositeOperation = 'source-over';
}

function startVideoLoop() {
  stopVideoLoop();
  const tick = () => {
    renderFrame();
    updateVideoUI();
    if (state.mediaType === 'video' && !refVideo.paused && !refVideo.ended) {
      rafId = requestAnimationFrame(tick);
    }
  };
  rafId = requestAnimationFrame(tick);
}

function stopVideoLoop() {
  if (rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

// ============================================================================
// CONTROLES DE MÍDIA E VÍDEO
// ============================================================================

function formatTime(sec) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function updateVideoUI() {
  if (state.mediaType !== 'video') return;
  const dur = refVideo.duration || 0;
  const cur = refVideo.currentTime || 0;
  videoSeek.value = dur > 0 ? (cur / dur) * 100 : 0;
  videoTime.textContent = formatTime(cur);
  const playing = !refVideo.paused && !refVideo.ended;
  iconPlay.classList.toggle('hidden', playing);
  iconPause.classList.toggle('hidden', !playing);
}

let currentMediaUrl = null;

function showMediaNotice(msg) {
  mediaNoticeText.textContent = msg;
  mediaNotice.classList.remove('hidden');
}

function hideMediaNotice() {
  mediaNotice.classList.add('hidden');
}

btnCloseNotice.addEventListener('click', hideMediaNotice);

function detectMediaKind(file) {
  const type = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|heic|heif|avif)$/.test(name)) {
    return 'image';
  }
  if (type.startsWith('video/') || /\.(mov|mp4|m4v|webm|mkv|avi|3gp)$/.test(name)) {
    return 'video';
  }
  return 'unknown';
}

function loadMediaFile(file) {
  if (!file) return;
  hideMediaNotice();
  if (currentMediaUrl) {
    URL.revokeObjectURL(currentMediaUrl);
    currentMediaUrl = null;
  }
  const url = URL.createObjectURL(file);
  currentMediaUrl = url;
  const kind = detectMediaKind(file);

  if (kind === 'image') {
    stopVideoLoop();
    refVideo.onerror = null;
    refVideo.onloadeddata = null;
    refVideo.oncanplay = null;
    refVideo.pause();
    refVideo.removeAttribute('src');
    const img = new Image();
    img.onload = () => {
      currentImage = img;
      state.mediaType = 'image';
      emptyPrompt.classList.add('hidden');
      videoBar.classList.add('hidden');
      mediaPickBar?.classList.remove('hidden');
      renderFrame();
    };
    img.onerror = () => {
      showMediaNotice('Não foi possível abrir esta imagem. Tente PNG ou JPG.');
    };
    img.src = url;
  } else if (kind === 'video') {
    stopVideoLoop();
    refVideo.onerror = null;
    refVideo.onloadeddata = null;
    refVideo.oncanplay = null;
    refVideo.pause();

    let videoReady = false;
    const onVideoReady = () => {
      if (videoReady || refVideo.readyState < 2) return;
      videoReady = true;
      state.mediaType = 'video';
      emptyPrompt.classList.add('hidden');
      videoBar.classList.remove('hidden');
      mediaPickBar?.classList.add('hidden');

      // Força decodificação do primeiro frame em Android/iOS/Chrome
      const playPromise = refVideo.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          refVideo.pause();
          refVideo.currentTime = 0;
          renderFrame();
          updateVideoUI();
        }).catch(() => {
          refVideo.currentTime = 0;
          renderFrame();
          updateVideoUI();
        });
      } else {
        refVideo.currentTime = 0;
        renderFrame();
        updateVideoUI();
      }
    };

    refVideo.onerror = () => {
      state.mediaType = currentImage ? 'image' : 'chart';
      videoBar.classList.add('hidden');
      mediaPickBar?.classList.remove('hidden');
      if (state.mediaType === 'chart') emptyPrompt.classList.remove('hidden');
      renderFrame();
      showMediaNotice('Este navegador não decodifica o codec deste vídeo (ex: .MOV ProRes ou HEVC 10-bit). Tente MP4 H.264 ou um frame PNG/JPG.');
    };
    refVideo.onloadeddata = onVideoReady;
    refVideo.oncanplay = onVideoReady;
    refVideo.src = url;
    refVideo.load();
  } else {
    showMediaNotice('Formato não reconhecido. Use vídeo (.mov, .mp4) ou foto (.png, .jpg).');
  }
}

mediaInput.addEventListener('change', (e) => {
  loadMediaFile(e.target.files?.[0]);
  mediaInput.value = '';
});

// Drag & Drop no PC
viewportWrap.addEventListener('dragover', (e) => {
  e.preventDefault();
  viewportWrap.classList.add('drag-over');
});
viewportWrap.addEventListener('dragleave', () => {
  viewportWrap.classList.remove('drag-over');
});
viewportWrap.addEventListener('drop', (e) => {
  e.preventDefault();
  viewportWrap.classList.remove('drag-over');
  const file = e.dataTransfer?.files?.[0];
  if (!file) return;
  if (/\.cube$/i.test(file.name)) {
    loadCubeFile(file);
  } else {
    loadMediaFile(file);
  }
});

// Atalho Espaço para Play/Pause no PC
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.mediaType === 'video') {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' && document.activeElement.type === 'text') return;
    e.preventDefault();
    btnPlayPause.click();
  }
});

btnPlayPause.addEventListener('click', () => {
  if (state.mediaType !== 'video') return;
  if (refVideo.paused) {
    refVideo.play();
    startVideoLoop();
  } else {
    refVideo.pause();
    stopVideoLoop();
    updateVideoUI();
  }
});

videoSeek.addEventListener('input', () => {
  if (state.mediaType !== 'video' || !refVideo.duration) return;
  refVideo.currentTime = (parseFloat(videoSeek.value) / 100) * refVideo.duration;
  renderFrame();
  updateVideoUI();
});

refVideo.addEventListener('seeked', () => renderFrame());

// ============================================================================
// COMPARAÇÃO ANTES / DEPOIS
// ============================================================================

const holdStart = (e) => {
  e.preventDefault();
  state.showOriginal = true;
  btnCompareHold.classList.add('active');
  renderFrame();
};
const holdEnd = () => {
  if (!state.showOriginal) return;
  state.showOriginal = false;
  btnCompareHold.classList.remove('active');
  renderFrame();
};

btnCompareHold.addEventListener('pointerdown', holdStart);
window.addEventListener('pointerup', holdEnd);
window.addEventListener('pointercancel', holdEnd);

btnSplitToggle.addEventListener('click', () => {
  state.splitEnabled = !state.splitEnabled;
  btnSplitToggle.classList.toggle('active', state.splitEnabled);
  splitOverlay.classList.toggle('hidden', !state.splitEnabled);
  splitOverlay.style.left = `${state.splitPos * 100}%`;
  renderFrame();
});

btnScopeToggle?.addEventListener('click', () => {
  state.scopeEnabled = !state.scopeEnabled;
  btnScopeToggle.classList.toggle('active', state.scopeEnabled);
  histogramBox?.classList.toggle('hidden', !state.scopeEnabled);
  renderFrame();
});

btnClippingToggle?.addEventListener('click', () => {
  state.clippingEnabled = !state.clippingEnabled;
  btnClippingToggle.classList.toggle('active', state.clippingEnabled);
  renderFrame();
});

let draggingSplit = false;
viewportWrap.addEventListener('pointerdown', (e) => {
  if (!state.splitEnabled) return;
  if (e.target.closest('.vp-tools') || e.target.closest('.empty-prompt')) return;
  draggingSplit = true;
  updateSplitFromEvent(e);
});
window.addEventListener('pointermove', (e) => {
  if (!draggingSplit) return;
  updateSplitFromEvent(e);
});
window.addEventListener('pointerup', () => { draggingSplit = false; });

function updateSplitFromEvent(e) {
  const rect = viewportWrap.getBoundingClientRect();
  const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0.05), 0.95);
  state.splitPos = x;
  splitOverlay.style.left = `${x * 100}%`;
  renderFrame();
}

// ============================================================================
// ESPAÇO DE COR & CST (9 PERFIS DE CÂMERA & IPHONE)
// ============================================================================

function syncProfileUI() {
  document.querySelectorAll('#profileGrid .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.space === state.params.inputSpace);
  });
  const isLog = state.params.inputSpace !== 'rec709';
  btnCST.classList.toggle('hidden', !isLog);
  btnCST.classList.toggle('active', state.params.includeCST);
}

function buildProfileButtons() {
  const grid = document.getElementById('profileGrid');
  if (!grid) return;
  grid.innerHTML = '';
  INPUT_SPACES.forEach((sp) => {
    const btn = document.createElement('button');
    btn.className = 'seg-btn';
    btn.dataset.space = sp.id;
    btn.textContent = sp.label;
    btn.addEventListener('click', () => {
      state.params.inputSpace = sp.id;
      syncProfileUI();
      renderFrame();
    });
    grid.appendChild(btn);
  });
  syncProfileUI();
}

btnCST.addEventListener('click', () => {
  state.params.includeCST = !state.params.includeCST;
  btnCST.classList.toggle('active', state.params.includeCST);
  renderFrame();
});

// ============================================================================
// UI DE CONTROLES (ABAS, SLIDERS, RODAS, PRESETS)
// ============================================================================

function setTopSegMode(mode) {
  document.querySelectorAll('.top-seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mode === mode);
  });
}

function showCategoryGrid() {
  categoryGrid?.classList.remove('hidden');
  detailPanel?.classList.add('hidden');
  setTopSegMode('grid');
}

function openTabPanel(tabName) {
  categoryGrid?.classList.add('hidden');
  detailPanel?.classList.remove('hidden');
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === `tab-${tabName}`));
  setTopSegMode(tabName === 'profile' ? 'profile' : 'sliders');
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => openTabPanel(btn.dataset.tab));
});

document.querySelectorAll('.cat-card').forEach((btn) => {
  btn.addEventListener('click', () => openTabPanel(btn.dataset.openTab));
});

btnBackToGrid?.addEventListener('click', showCategoryGrid);

document.querySelectorAll('.top-seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    if (mode === 'grid') showCategoryGrid();
    else if (mode === 'sliders') openTabPanel('light');
    else if (mode === 'profile') openTabPanel('profile');
  });
});

const SLIDER_GROUPS = {
  light: [
    { key: 'lutMix', label: 'Intensidade (Mix)', min: 0, max: 100, step: 1, def: 100, fmt: (v) => `${Math.round(v)}%` },
    { key: 'exposure', label: 'Exposição', min: -2.5, max: 2.5, step: 0.05, def: 0, fmt: (v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV` },
    { key: 'hdr', label: 'HDR (Céu e Sombras)', min: 0, max: 100, step: 1, def: 0 },
    { key: 'contrast', label: 'Contraste', min: -100, max: 100, step: 1, def: 0 },
    { key: 'highlights', label: 'Realces', min: -100, max: 100, step: 1, def: 0 },
    { key: 'shadows', label: 'Sombras', min: -100, max: 100, step: 1, def: 0 },
    { key: 'whites', label: 'Brancos', min: -100, max: 100, step: 1, def: 0 },
    { key: 'blacks', label: 'Pretos', min: -100, max: 100, step: 1, def: 0 }
  ],
  color: [
    { key: 'temperature', label: 'Temperatura', min: -100, max: 100, step: 1, def: 0 },
    { key: 'tint', label: 'Matiz (Tint)', min: -100, max: 100, step: 1, def: 0 },
    { key: 'saturation', label: 'Saturação', min: -100, max: 100, step: 1, def: 0 },
    { key: 'vibrance', label: 'Vibração', min: -100, max: 100, step: 1, def: 0 }
  ],
  film: [
    { key: 'filmCurve', label: 'Curva S (Cinema)', min: 0, max: 100, step: 1, def: 0 },
    { key: 'rolloff', label: 'Rolloff de Realces', min: 0, max: 100, step: 1, def: 25 },
    { key: 'fade', label: 'Fade (Preto Fosco)', min: 0, max: 100, step: 1, def: 0 }
  ]
};

const sliderBindings = new Map();

function formatVal(cfg, v) {
  if (cfg.fmt) return cfg.fmt(v);
  return `${v > 0 && cfg.min < 0 ? '+' : ''}${Math.round(v)}`;
}

function buildSliders() {
  Object.entries(SLIDER_GROUPS).forEach(([group, items]) => {
    const container = document.getElementById(`sliders-${group}`);
    container.innerHTML = '';
    items.forEach((cfg) => {
      const row = document.createElement('div');
      row.className = 'slider-row';

      const head = document.createElement('div');
      head.className = 'slider-head';

      const label = document.createElement('span');
      label.className = 'slider-label';
      label.textContent = cfg.label;

      const valBadge = document.createElement('span');
      valBadge.className = 'slider-val';
      valBadge.title = 'Toque para zerar';
      valBadge.textContent = formatVal(cfg, state.params[cfg.key]);

      const input = document.createElement('input');
      input.type = 'range';
      input.className = 'grade-range';
      input.min = cfg.min;
      input.max = cfg.max;
      input.step = cfg.step;
      input.value = state.params[cfg.key];

      input.addEventListener('input', () => {
        const v = parseFloat(input.value);
        state.params[cfg.key] = v;
        valBadge.textContent = formatVal(cfg, v);
        state.activePreset = null;
        highlightPreset();
        renderFrame();
      });

      // Toque no badge ou duplo toque no slider reseta para o padrão
      valBadge.addEventListener('click', () => {
        state.params[cfg.key] = cfg.def;
        input.value = cfg.def;
        valBadge.textContent = formatVal(cfg, cfg.def);
        renderFrame();
      });

      head.append(label, valBadge);
      row.append(head, input);
      container.appendChild(row);
      sliderBindings.set(cfg.key, { input, valBadge, cfg });
    });
  });
}

const WHEEL_DEFS = [
  { name: 'Sombras (Lift)', hueKey: 'shadowHue', amtKey: 'shadowAmt' },
  { name: 'Meios-tons (Gamma)', hueKey: 'midHue', amtKey: 'midAmt' },
  { name: 'Realces (Gain)', hueKey: 'highHue', amtKey: 'highAmt' }
];
const wheelBindings = [];

let syncHSLPanel = () => {};

function buildHSLPanel() {
  const container = document.getElementById('hslPanel');
  if (!container) return;
  container.innerHTML = '';

  const swatchesRow = document.createElement('div');
  swatchesRow.className = 'hsl-swatches';

  const headerRow = document.createElement('div');
  headerRow.className = 'hsl-band-header';
  const bandTitle = document.createElement('span');
  bandTitle.className = 'hsl-band-name';
  const resetBandBtn = document.createElement('button');
  resetBandBtn.className = 'hsl-reset-btn';
  resetBandBtn.textContent = 'Zerar cor';
  headerRow.append(bandTitle, resetBandBtn);

  const slidersWrap = document.createElement('div');
  slidersWrap.className = 'sliders-list';

  const hslChannels = [
    { arrKey: 'hslHue', label: 'Matiz (Hue)' },
    { arrKey: 'hslSat', label: 'Saturação' },
    { arrKey: 'hslLum', label: 'Luminância' }
  ];

  const channelEls = hslChannels.map((ch) => {
    const row = document.createElement('div');
    row.className = 'slider-row';
    const head = document.createElement('div');
    head.className = 'slider-head';
    const label = document.createElement('span');
    label.className = 'slider-label';
    label.textContent = ch.label;
    const valBadge = document.createElement('span');
    valBadge.className = 'slider-val';
    valBadge.title = 'Toque para zerar';

    const input = document.createElement('input');
    input.type = 'range';
    input.className = 'grade-range';
    input.min = -100;
    input.max = 100;
    input.step = 1;

    input.addEventListener('input', () => {
      const idx = state.selectedHslBand;
      const v = parseFloat(input.value);
      state.params[ch.arrKey][idx] = v;
      valBadge.textContent = `${v > 0 ? '+' : ''}${Math.round(v)}`;
      state.activePreset = null;
      highlightPreset();
      syncSwatches();
      renderFrame();
    });

    valBadge.addEventListener('click', () => {
      const idx = state.selectedHslBand;
      state.params[ch.arrKey][idx] = 0;
      input.value = 0;
      valBadge.textContent = '0';
      syncSwatches();
      renderFrame();
    });

    head.append(label, valBadge);
    row.append(head, input);
    slidersWrap.appendChild(row);
    return { arrKey: ch.arrKey, input, valBadge };
  });

  const swatchBtns = HSL_BANDS.map((band, idx) => {
    const btn = document.createElement('button');
    btn.className = 'hsl-swatch-btn';
    btn.title = band.name;
    btn.style.setProperty('--swatch-color', band.color);
    btn.innerHTML = `<span class="hsl-dot"></span>`;
    btn.addEventListener('click', () => {
      state.selectedHslBand = idx;
      syncHSLPanel();
    });
    swatchesRow.appendChild(btn);
    return btn;
  });

  function syncSwatches() {
    let anyEdited = false;
    swatchBtns.forEach((btn, idx) => {
      const edited =
        state.params.hslHue[idx] !== 0 ||
        state.params.hslSat[idx] !== 0 ||
        state.params.hslLum[idx] !== 0;
      btn.classList.toggle('active', idx === state.selectedHslBand);
      btn.classList.toggle('edited', edited);
      if (idx === state.selectedHslBand) anyEdited = edited;
    });
    resetBandBtn.disabled = !anyEdited;
  }

  resetBandBtn.addEventListener('click', () => {
    const idx = state.selectedHslBand;
    state.params.hslHue[idx] = 0;
    state.params.hslSat[idx] = 0;
    state.params.hslLum[idx] = 0;
    syncHSLPanel();
    renderFrame();
  });

  syncHSLPanel = () => {
    const idx = state.selectedHslBand;
    bandTitle.textContent = HSL_BANDS[idx].name;
    channelEls.forEach(({ arrKey, input, valBadge }) => {
      const v = state.params[arrKey][idx] || 0;
      input.value = v;
      valBadge.textContent = `${v > 0 ? '+' : ''}${Math.round(v)}`;
    });
    syncSwatches();
  };

  container.append(swatchesRow, headerRow, slidersWrap);
  syncHSLPanel();
}

function buildWheels() {
  const container = document.getElementById('wheelsList');
  container.innerHTML = '';
  WHEEL_DEFS.forEach((w) => {
    const card = document.createElement('div');
    card.className = 'wheel-card';

    const head = document.createElement('div');
    head.className = 'wheel-head';

    const title = document.createElement('div');
    title.className = 'wheel-title';
    const swatch = document.createElement('span');
    swatch.className = 'wheel-swatch';
    const label = document.createElement('span');
    label.textContent = w.name;
    title.append(swatch, label);

    const amtBadge = document.createElement('span');
    amtBadge.className = 'slider-val';

    const hueInput = document.createElement('input');
    hueInput.type = 'range';
    hueInput.className = 'hue-range';
    hueInput.min = 0;
    hueInput.max = 360;
    hueInput.step = 1;

    const amtInput = document.createElement('input');
    amtInput.type = 'range';
    amtInput.className = 'grade-range';
    amtInput.min = 0;
    amtInput.max = 100;
    amtInput.step = 1;

    const syncVisual = () => {
      const h = state.params[w.hueKey];
      const a = state.params[w.amtKey];
      hueInput.value = h;
      amtInput.value = a;
      amtBadge.textContent = `${Math.round(a)}%`;
      swatch.style.background = `hsl(${h}, 85%, ${a > 0 ? 55 : 25}%)`;
    };

    hueInput.addEventListener('input', () => {
      state.params[w.hueKey] = parseFloat(hueInput.value);
      if (state.params[w.amtKey] === 0) state.params[w.amtKey] = 18;
      syncVisual();
      renderFrame();
    });

    amtInput.addEventListener('input', () => {
      state.params[w.amtKey] = parseFloat(amtInput.value);
      syncVisual();
      renderFrame();
    });

    amtBadge.addEventListener('click', () => {
      state.params[w.amtKey] = 0;
      syncVisual();
      renderFrame();
    });

    head.append(title, amtBadge);
    card.append(head, hueInput, amtInput);
    container.appendChild(card);
    syncVisual();
    wheelBindings.push(syncVisual);
  });
}

const CUSTOM_PRESETS_KEY = 'lut_studio_custom_presets_v1';

function loadCustomPresets() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_PRESETS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveCustomPresets(list) {
  try {
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(list));
  } catch {}
}

function renderCustomPresets() {
  const grid = document.getElementById('customPresetsGrid');
  if (!grid) return;
  const list = loadCustomPresets();
  grid.innerHTML = '';
  grid.classList.toggle('hidden', list.length === 0);
  list.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.className = 'preset-card';
    btn.dataset.preset = `custom_${idx}`;
    btn.innerHTML = `<span class="preset-name">${item.name}</span><span class="custom-preset-del" title="Excluir">×</span>`;
    btn.addEventListener('click', (e) => {
      if (e.target.classList.contains('custom-preset-del')) {
        const next = loadCustomPresets().filter((_, i) => i !== idx);
        saveCustomPresets(next);
        renderCustomPresets();
        return;
      }
      const keepSpace = state.params.inputSpace;
      const keepCST = state.params.includeCST;
      state.params = cloneParams({ ...item.params, inputSpace: keepSpace, includeCST: keepCST });
      state.activePreset = `custom_${idx}`;
      syncAllControls();
      renderFrame();
    });
    grid.appendChild(btn);
  });
  highlightPreset();
}

document.getElementById('btnSaveCustomPreset')?.addEventListener('click', () => {
  const name = prompt('Nome do seu Look:');
  if (!name || !name.trim()) return;
  const list = loadCustomPresets();
  list.unshift({ name: name.trim().slice(0, 28), params: cloneParams(state.params) });
  saveCustomPresets(list);
  state.activePreset = 'custom_0';
  renderCustomPresets();
});

function buildPresets() {
  const grid = document.getElementById('presetsGrid');
  grid.innerHTML = '';
  PRESETS.forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'preset-card';
    btn.dataset.preset = p.id;
    btn.innerHTML = `<span class="preset-name">${p.name}</span>`;
    btn.addEventListener('click', () => {
      const keepSpace = state.params.inputSpace;
      const keepCST = state.params.includeCST;
      state.params = cloneParams({ ...p.patch, inputSpace: keepSpace, includeCST: keepCST });
      state.activePreset = p.id;
      syncAllControls();
      renderFrame();
    });
    grid.appendChild(btn);
  });
  renderCustomPresets();
  highlightPreset();
}

function highlightPreset() {
  document.querySelectorAll('.preset-card').forEach((el) => {
    el.classList.toggle('active', el.dataset.preset === state.activePreset);
  });
}

function syncAllControls() {
  sliderBindings.forEach(({ input, valBadge, cfg }, key) => {
    input.value = state.params[key];
    valBadge.textContent = formatVal(cfg, state.params[key]);
  });
  syncHSLPanel();
  syncCurveEditor();
  wheelBindings.forEach((fn) => fn());
  highlightPreset();
}

btnResetAll.addEventListener('click', () => {
  const keepSpace = state.params.inputSpace;
  const keepCST = state.params.includeCST;
  state.params = cloneParams({ inputSpace: keepSpace, includeCST: keepCST });
  state.activePreset = null;
  syncAllControls();
  renderFrame();
});

// ============================================================================
// EXPORTAÇÃO .CUBE
// ============================================================================

function updateExportSummary() {
  const spaceObj = INPUT_SPACES.find((s) => s.id === state.params.inputSpace);
  const spaceLabel = spaceObj ? spaceObj.label : 'Rec.709';
  const isLog = state.params.inputSpace !== 'rec709';
  const cstText = state.baseLut
    ? `LUT Base (${state.baseLut.title}) + seus ajustes`
    : isLog
      ? (state.params.includeCST ? 'Inclui conversão Log → Rec.709' : 'Apenas Look Criativo (sem conversão Log)')
      : 'Padrão Rec.709';
  exportSummary.innerHTML = `
    <strong>Entrada:</strong> ${spaceLabel}<br>
    <strong>Pipeline:</strong> ${cstText}<br>
    <strong>Formato:</strong> 3D LUT (.cube) ${state.lutSize}×${state.lutSize}×${state.lutSize}
  `;
}

btnOpenExport.addEventListener('click', () => {
  updateExportSummary();
  const canShare = typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
  btnShareCube.classList.toggle('hidden', !canShare);
  exportModal.classList.remove('hidden');
});

const closeExport = () => exportModal.classList.add('hidden');
btnCloseExport.addEventListener('click', closeExport);
modalBackdrop.addEventListener('click', closeExport);

document.querySelectorAll('#lutSizeGroup .seg-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#lutSizeGroup .seg-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.lutSize = parseInt(btn.dataset.size, 10);
    updateExportSummary();
  });
});

function buildCubeFile() {
  const rawName = (lutNameInput.value || 'Meu_Look').trim().replace(/[^a-zA-Z0-9_-]+/g, '_');
  const filename = `${rawName}.cube`;
  const content = generateCubeLUT(state.params, state.lutSize, rawName, state.baseLut);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  return { filename, blob };
}

btnDownloadCube.addEventListener('click', () => {
  const { filename, blob } = buildCubeFile();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  closeExport();
});

btnShareCube.addEventListener('click', async () => {
  const { filename, blob } = buildCubeFile();
  const file = new File([blob], filename, { type: 'application/octet-stream' });
  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      closeExport();
    }
  } catch (err) {
    if (err.name !== 'AbortError') {
      alert('Não foi possível compartilhar. Use "Salvar .cube".');
    }
  }
});

// ============================================================================
// EDITOR DE CURVAS LIVRE (TOUCH + MOUSE)
// ============================================================================

let selectedCurveIdx = -1;
let draggingCurveIdx = -1;

const CURVE_PRESETS = {
  s_soft: [[0, 0], [0.25, 0.20], [0.75, 0.80], [1, 1]],
  crush_blacks: [[0, 0], [0.12, 0.01], [0.5, 0.54], [1, 1]],
  matte: [[0, 0.08], [0.25, 0.25], [0.75, 0.78], [1, 0.96]],
  rolloff: [[0, 0], [0.35, 0.37], [0.75, 0.84], [1, 0.95]]
};

const CURVE_CHANNEL_MAP = {
  m: { key: 'curvePoints', color: '#FFFFFF' },
  r: { key: 'curveR',      color: '#EF4444' },
  g: { key: 'curveG',      color: '#22C55E' },
  b: { key: 'curveB',      color: '#3B82F6' }
};

function getActiveCurvePoints() {
  const cfg = CURVE_CHANNEL_MAP[state.activeCurveChannel] || CURVE_CHANNEL_MAP.m;
  return state.params[cfg.key];
}

function setActiveCurvePoints(pts) {
  const cfg = CURVE_CHANNEL_MAP[state.activeCurveChannel] || CURVE_CHANNEL_MAP.m;
  state.params[cfg.key] = pts;
}

function updateCurveTexture() {
  currentCurveLut = buildCurveBundle(state.params);
  if (gl && curveTex) {
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, curveTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, currentCurveLut.texData);
  }
}

function drawCurveCanvas() {
  if (!curveCanvas) return;
  const ctx = curveCanvas.getContext('2d');
  const w = curveCanvas.width;
  const h = curveCanvas.height;
  const pad = 10;
  const gw = w - pad * 2;
  const gh = h - pad * 2;

  ctx.clearRect(0, 0, w, h);

  // Grid 4x4
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const gx = pad + (gw * i) / 4;
    const gy = pad + (gh * i) / 4;
    ctx.beginPath(); ctx.moveTo(gx, pad); ctx.lineTo(gx, pad + gh); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pad, gy); ctx.lineTo(pad + gw, gy); ctx.stroke();
  }

  // Diagonal de referência
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad, pad + gh);
  ctx.lineTo(pad + gw, pad);
  ctx.stroke();
  ctx.setLineDash([]);

  // Curva interpolada
  const chCfg = CURVE_CHANNEL_MAP[state.activeCurveChannel] || CURVE_CHANNEL_MAP.m;
  const table = currentCurveLut[state.activeCurveChannel] || currentCurveLut.m;
  ctx.strokeStyle = chCfg.color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let i = 0; i < 256; i++) {
    const px = pad + (i / 255) * gw;
    const py = pad + (1 - table[i]) * gh;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Pontos de controle
  const activePts = getActiveCurvePoints();
  activePts.forEach(([x, y], idx) => {
    const px = pad + x * gw;
    const py = pad + (1 - y) * gh;
    const isSel = idx === selectedCurveIdx;
    ctx.beginPath();
    ctx.arc(px, py, isSel ? 6.5 : 5, 0, Math.PI * 2);
    ctx.fillStyle = isSel ? chCfg.color : '#f8fafc';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0b0e14';
    ctx.stroke();
  });

  if (btnRemoveCurvePt) {
    btnRemoveCurvePt.disabled = !(selectedCurveIdx > 0 && selectedCurveIdx < activePts.length - 1);
  }
}

function syncCurveEditor() {
  updateCurveTexture();
  drawCurveCanvas();
}

function buildCurveEditor() {
  if (!curveCanvas) return;
  const pad = 10;

  const getNormPos = (e) => {
    const rect = curveCanvas.getBoundingClientRect();
    const scaleX = curveCanvas.width / rect.width;
    const scaleY = curveCanvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;
    const gw = curveCanvas.width - pad * 2;
    const gh = curveCanvas.height - pad * 2;
    return {
      cx,
      cy,
      x: Math.max(0, Math.min(1, (cx - pad) / gw)),
      y: Math.max(0, Math.min(1, 1 - (cy - pad) / gh)),
      gw,
      gh
    };
  };

  curveCanvas.addEventListener('pointerdown', (e) => {
    const { cx, cy, x, y, gw, gh } = getNormPos(e);
    const pts = getActiveCurvePoints();
    let hit = -1;
    let minD = 20;
    pts.forEach(([pxN, pyN], idx) => {
      const px = pad + pxN * gw;
      const py = pad + (1 - pyN) * gh;
      const d = Math.hypot(cx - px, cy - py);
      if (d < minD) {
        minD = d;
        hit = idx;
      }
    });

    if (hit !== -1) {
      selectedCurveIdx = hit;
      draggingCurveIdx = hit;
    } else if (pts.length < 10) {
      const nx = Math.max(0.02, Math.min(0.98, x));
      pts.push([nx, y]);
      pts.sort((a, b) => a[0] - b[0]);
      selectedCurveIdx = pts.findIndex((p) => p[0] === nx && p[1] === y);
      draggingCurveIdx = selectedCurveIdx;
      state.activePreset = null;
      highlightPreset();
      syncCurveEditor();
      renderFrame();
    }
    curveCanvas.setPointerCapture(e.pointerId);
    drawCurveCanvas();
  });

  curveCanvas.addEventListener('pointermove', (e) => {
    if (draggingCurveIdx === -1) return;
    const { x, y } = getNormPos(e);
    const pts = getActiveCurvePoints();
    const last = pts.length - 1;
    if (draggingCurveIdx === 0) {
      pts[0][0] = 0;
      pts[0][1] = y;
    } else if (draggingCurveIdx === last) {
      pts[last][0] = 1;
      pts[last][1] = y;
    } else {
      const minX = pts[draggingCurveIdx - 1][0] + 0.02;
      const maxX = pts[draggingCurveIdx + 1][0] - 0.02;
      pts[draggingCurveIdx][0] = Math.max(minX, Math.min(maxX, x));
      pts[draggingCurveIdx][1] = y;
    }
    state.activePreset = null;
    highlightPreset();
    syncCurveEditor();
    renderFrame();
  });

  const endDrag = () => { draggingCurveIdx = -1; };
  curveCanvas.addEventListener('pointerup', endDrag);
  curveCanvas.addEventListener('pointercancel', endDrag);

  curveCanvas.addEventListener('dblclick', () => {
    const pts = getActiveCurvePoints();
    if (selectedCurveIdx > 0 && selectedCurveIdx < pts.length - 1) {
      pts.splice(selectedCurveIdx, 1);
      selectedCurveIdx = -1;
      syncCurveEditor();
      renderFrame();
    }
  });

  btnRemoveCurvePt?.addEventListener('click', () => {
    const pts = getActiveCurvePoints();
    if (selectedCurveIdx > 0 && selectedCurveIdx < pts.length - 1) {
      pts.splice(selectedCurveIdx, 1);
      selectedCurveIdx = -1;
      syncCurveEditor();
      renderFrame();
    }
  });

  btnResetCurve?.addEventListener('click', () => {
    setActiveCurvePoints([[0, 0], [1, 1]]);
    selectedCurveIdx = -1;
    syncCurveEditor();
    renderFrame();
  });

  document.querySelectorAll('.curve-ch-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCurveChannel = btn.dataset.ch;
      selectedCurveIdx = -1;
      document.querySelectorAll('.curve-ch-btn').forEach((b) => b.classList.toggle('active', b === btn));
      drawCurveCanvas();
    });
  });

  document.querySelectorAll('.curve-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = CURVE_PRESETS[btn.dataset.curve];
      if (!preset) return;
      setActiveCurvePoints(preset.map(([x, y]) => [x, y]));
      selectedCurveIdx = -1;
      state.activePreset = null;
      highlightPreset();
      syncCurveEditor();
      renderFrame();
    });
  });

  syncCurveEditor();
}

// ============================================================================
// IMPORTAÇÃO E ANÁLISE DE .CUBE
// ============================================================================

function renderImportedLutCard() {
  const a = state.baseLutAnalysis;
  if (!a) {
    importedLutCard.classList.add('hidden');
    return;
  }
  importedLutTitle.textContent = a.title;
  const statusLabel = state.baseLut ? 'Ativo como LUT Base (100% fiel)' : 'Convertido para Sliders';
  importedLutMeta.textContent = `${a.size}×${a.size}×${a.size} · ${statusLabel}`;
  importedLutTags.innerHTML = '';
  const tags = a.tags.length ? a.tags : ['Neutro / Sem alterações fortes'];
  tags.forEach((t) => {
    const span = document.createElement('span');
    span.className = 'imported-lut-tag';
    span.textContent = t;
    importedLutTags.appendChild(span);
  });
  btnApplyLutToSliders.classList.toggle('hidden', !state.baseLut);
  importedLutCard.classList.remove('hidden');
}

async function loadCubeFile(file) {
  if (!file) return;
  hideMediaNotice();
  try {
    const text = await file.text();
    const lut = parseCubeLUT(text);

    // Se foi criado pelo LUT Studio, restaura todos os ajustes editáveis
    if (lut.savedState) {
      state.baseLut = null;
      state.params = cloneParams(lut.savedState);
      state.activePreset = null;
      syncProfileUI();
      lutNameInput.value = lut.title || 'Meu_Look_Editado';
      state.baseLutAnalysis = {
        title: lut.title,
        size: lut.size,
        isLogTo709: state.params.inputSpace !== 'rec709' && state.params.includeCST,
        detectedInputSpace: state.params.inputSpace,
        tags: ['Projeto LUT Studio reaberto', 'Todos os ajustes restaurados para edição']
      };
      syncAllControls();
      renderImportedLutCard();
      document.querySelector('.tab-btn[data-tab="presets"]')?.click();
      renderFrame();
      return;
    }

    const analysis = analyzeCubeLUT(lut);
    state.baseLut = lut;
    state.baseLutAnalysis = analysis;

    if (gl && baseLutTex) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_3D, baseLutTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA, lut.size, lut.size, lut.size, 0, gl.RGBA, gl.UNSIGNED_BYTE, lut.texData);
    }

    // Zera os sliders ao carregar LUT base para não duplicar ajustes
    const keepSpace = state.params.inputSpace;
    const keepCST = state.params.includeCST;
    state.params = cloneParams({ inputSpace: keepSpace, includeCST: keepCST, rolloff: 0 });
    state.activePreset = null;
    syncAllControls();
    renderImportedLutCard();

    // Vai para a aba Presets para mostrar a análise imediatamente
    document.querySelector('.tab-btn[data-tab="presets"]')?.click();
    renderFrame();
  } catch (err) {
    showMediaNotice(err.message || 'Erro ao ler o arquivo .cube.');
  }
}

cubeInput.addEventListener('change', (e) => {
  loadCubeFile(e.target.files?.[0]);
  cubeInput.value = '';
});

btnRemoveBaseLut.addEventListener('click', () => {
  state.baseLut = null;
  state.baseLutAnalysis = null;
  renderImportedLutCard();
  renderFrame();
});

btnApplyLutToSliders.addEventListener('click', () => {
  if (!state.baseLutAnalysis) return;
  const a = state.baseLutAnalysis;
  state.baseLut = null;
  state.params = cloneParams({
    ...a.patch,
    inputSpace: a.detectedInputSpace,
    includeCST: a.isLogTo709
  });
  state.activePreset = null;
  syncProfileUI();
  syncAllControls();
  renderImportedLutCard();
  renderFrame();
});

// Inicialização
initWebGL();
buildProfileButtons();
buildPresets();
buildSliders();
buildHSLPanel();
buildWheels();
buildCurveEditor();
renderFrame();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
