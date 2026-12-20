// E.V. Universal AI HUD v11.3 — Full-Signature Declarative 60fps DPR=1 Canvas Engine
// Pure data-driven renderer (0 eval, 0 new Function, 100% Gemini CSP-safe)

export function clamp(val, min, max) {
  const n = Number(val);
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function fillGrad(ctx, W, H, top, bot, mid) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top);
  if (mid) g.addColorStop(0.5, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawCoverImage(ctx, img, W, H, t = 0, px = 0, py = 0, opts = {}) {
  if (!img || !img.complete || !img.naturalWidth || !img.naturalHeight) return false;
  const zoom = 1.055 + Math.sin(t * 0.34) * 0.022;
  const ir = img.naturalWidth / img.naturalHeight;
  const cr = W / Math.max(1, H);
  let dw, dh;
  if (cr > ir) { dw = W * zoom; dh = dw / ir; }
  else { dh = H * zoom; dw = dh * ir; }
  const driftX = Math.sin(t * 0.22) * W * 0.012 + (px || 0) * 14;
  const driftY = Math.cos(t * 0.18) * H * 0.010 + (py || 0) * 10;
  const dx = (W - dw) * 0.5 + driftX;
  const dy = (H - dh) * 0.5 + driftY;
  ctx.save();
  ctx.globalAlpha = opts.opacity ?? 0.94;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, dx, dy, dw, dh);
  const scrim = opts.scrim ?? 0.12;
  if (scrim > 0) {
    const g = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
    g.addColorStop(0, `rgba(4, 6, 14, ${(scrim * 0.55).toFixed(3)})`);
    g.addColorStop(1, `rgba(4, 6, 14, ${scrim.toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
  return true;
}


function radialBloom(ctx, x, y, r, rgba0, rgba1 = "rgba(0,0,0,0)") {
  if (r <= 1) return;
  const g = ctx.createRadialGradient(x, y, Math.min(2, r * 0.05), x, y, r);
  g.addColorStop(0, rgba0);
  g.addColorStop(1, rgba1);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function drawEdgeVignette(ctx, W, H, rgb, strength = 0.12) {
  const rOut = Math.hypot(W, H) * 0.62;
  const rIn = Math.min(W, H) * 0.24;
  const g = ctx.createRadialGradient(W * 0.5, H * 0.5, rIn, W * 0.5, H * 0.5, rOut);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(0.68, `rgba(${rgb}, ${(strength * 0.35).toFixed(3)})`);
  g.addColorStop(1, `rgba(${rgb}, ${strength.toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawSilkWeb(ctx, cx, cy, maxR, spokes, rings, rot, strokeStyle, pulseR = 0, pulseColor = null) {
  if (maxR <= 2) return;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = Math.max(0.75, Math.min(1.3, maxR / 340));
  ctx.beginPath();
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
  }
  for (let r = 1; r <= rings; r++) {
    const rad = (r / rings) * maxR;
    for (let i = 0; i < spokes; i++) {
      const a1 = (i / spokes) * Math.PI * 2;
      const a2 = ((i + 1) / spokes) * Math.PI * 2;
      const midA = (a1 + a2) * 0.5;
      ctx.moveTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
      ctx.quadraticCurveTo(
        Math.cos(midA) * rad * 0.87,
        Math.sin(midA) * rad * 0.87,
        Math.cos(a2) * rad,
        Math.sin(a2) * rad
      );
    }
  }
  ctx.stroke();

  if (pulseR > 0) {
    const pCol = pulseColor || strokeStyle;
    ctx.strokeStyle = pCol;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, pulseR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pCol;
    const nodeR = Math.max(1.5, Math.min(2.5, maxR / 170));
    for (let i = 0; i < spokes; i += 2) {
      const a = (i / spokes) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * pulseR, Math.sin(a) * pulseR, nodeR, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLightningArc(ctx, x1, y1, x2, y2, segs, jitter, color, width, branch = false) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  let bx = x1;
  let by = y1;
  for (let i = 1; i < segs; i++) {
    const k = i / segs;
    const nx = x1 + (x2 - x1) * k + (Math.random() - 0.5) * jitter;
    const ny = y1 + (y2 - y1) * k + (Math.random() - 0.5) * jitter;
    ctx.lineTo(nx, ny);
    if (branch && i === Math.floor(segs * 0.5)) { bx = nx; by = ny; }
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
  if (branch) {
    ctx.lineWidth = width * 0.55;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    const span = jitter * 4.5;
    const ex = bx + (Math.random() - 0.5) * span;
    const ey = by + (Math.random() - 0.5) * span;
    ctx.lineTo((bx + ex) * 0.5 + (Math.random() - 0.5) * jitter, (by + ey) * 0.5 + (Math.random() - 0.5) * jitter);
    ctx.lineTo(ex, ey);
    ctx.stroke();
  }
  ctx.restore();
}

function drawHexGridEdges(ctx, W, H, rgb, t, edgeFrac = 0.30, maxAlpha = 0.14) {
  const size = clamp(Math.min(W, H) * 0.045, 16, 44);
  const dx = size * 1.5;
  const dy = size * Math.sqrt(3);
  ctx.save();
  ctx.lineWidth = 1;
  for (let col = 0; col <= Math.ceil(W / dx) + 1; col++) {
    const px = col * dx;
    const edgeFactor = Math.max(0, 1 - Math.min(px, W - px) / (W * edgeFrac));
    if (edgeFactor <= 0.05) continue;
    for (let row = 0; row <= Math.ceil(H / dy) + 1; row++) {
      const py = row * dy + (col % 2 ? dy * 0.5 : 0);
      const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5 + col * 0.65 + row * 0.5));
      ctx.strokeStyle = `rgba(${rgb}, ${(pulse * edgeFactor * maxAlpha).toFixed(3)})`;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const hx = px + Math.cos(ang) * (size * 0.84);
        const hy = py + Math.sin(ang) * (size * 0.84);
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawHalftoneCorner(ctx, cx, cy, rgb, rMax, t) {
  if (rMax <= 4) return;
  ctx.save();
  ctx.fillStyle = `rgba(${rgb}, 0.18)`;
  const step = Math.max(10, Math.round(rMax / 12));
  const dotMax = Math.max(2.1, rMax / 64);
  for (let y = -rMax; y <= rMax; y += step) {
    for (let x = -rMax; x <= rMax; x += step) {
      const d = Math.hypot(x, y);
      if (d > rMax) continue;
      const rad = Math.max(0.6, (1 - d / rMax) * dotMax * (0.75 + 0.25 * Math.sin(t * 2 + d * 0.03)));
      ctx.beginPath();
      ctx.arc(cx + x, cy + y, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function mountDeclarativeTheme(canvas, ctx, themeSpec, opts = {}) {
  const spec = themeSpec || {};
  const layers = Array.isArray(spec.layers) ? spec.layers : [];
  const bg = spec.bg || ["#030713", "#071024", "#040a18"];
  let bgImg = null;
  if (spec.bgImage && typeof Image !== "undefined") {
    bgImg = new Image();
    bgImg.crossOrigin = "anonymous";
    bgImg.src = spec.bgImage;
  }
  const blooms = Array.isArray(spec.blooms) ? spec.blooms : [];
  const vigRgb = spec.vignetteRgb || spec.accentRgb || "0, 229, 255";
  const vigAlpha = spec.vignetteAlpha ?? 0.12;

  const pools = layers.map((layer) => {
    const count = clamp(layer.count ?? 30, 1, 160);
    switch (layer.type) {
      case "sparks":
      case "fireflies":
        return Array.from({ length: count }, () => ({
          x: Math.random(), y: Math.random(),
          vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005,
          r: (layer.minR ?? 0.9) + Math.random() * (layer.maxR ?? 2.1), p: Math.random() * Math.PI * 2
        }));
      case "stars":
        return Array.from({ length: count }, () => ({
          x: Math.random(), y: Math.random() * (layer.maxY ?? 1),
          s: 0.6 + Math.random() * 1.6, p: Math.random() * Math.PI * 2,
          c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "#ffffff"
        }));
      case "rain":
        return Array.from({ length: count }, (_, i) => ({
          x: Math.random(), y: Math.random(),
          lenFrac: 0.018 + Math.random() * 0.034, sp: 0.011 + Math.random() * 0.016,
          depth: i % 2 === 0 ? 1 : 0.6,
          c: layer.colors ? layer.colors[i % layer.colors.length] : (layer.color || "rgba(186,230,253,0.38)")
        }));
      case "petals":
        return Array.from({ length: count }, () => ({
          x: Math.random(), y: Math.random(),
          vx: 0.00065 + Math.random() * 0.0008, vy: 0.00048 + Math.random() * 0.0008,
          sz: 4.2 + Math.random() * 4.5, p: Math.random() * Math.PI * 2,
          c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "rgba(251,113,133,0.72)"
        }));
      case "speedLines":
        return Array.from({ length: count }, (_, i) => ({
          side: i % 2, x: Math.random(), y: Math.random(),
          lenFrac: 0.04 + Math.random() * 0.09, sp: 0.018 + Math.random() * 0.026,
          w: 0.8 + Math.random() * 1.4, a: 0.16 + Math.random() * 0.34
        }));
      case "koi":
        return Array.from({ length: count }, (_, i) => ({
          x: Math.random(), y: i < 2 ? 0.14 + i * 0.13 : 0.68 + (i - 2) * 0.11,
          vx: (i % 2 ? -1 : 1) * (0.00048 + Math.random() * 0.00038),
          sz: 0.82 + Math.random() * 0.42, phase: i * 1.45,
          hue: i % 2 ? "#fb923c" : "#f8fafc", spot: i % 2 ? "#fff7ed" : "#ef4444"
        }));
      case "jellyfish":
        return Array.from({ length: count }, (_, i) => ({
          x: i % 2 === 0 ? 0.09 + i * 0.055 : 0.78 + (i % 2) * 0.11,
          y: 0.24 + (i % 3) * 0.25, sz: 0.74 + Math.random() * 0.44, p: i * 1.7,
          c: i % 2 ? "#f472b6" : "#38bdf8"
        }));
      case "shoots":
        return Array.from({ length: count }, (_, i) => ({
          x: Math.random() * 0.72, y: Math.random() * 0.34, life: i * 1.65
        }));
      case "grain":
        return Array.from({ length: count }, () => ({
          x: Math.random(), y: Math.random(), a: 0.04 + Math.random() * 0.08
        }));
      case "gwenDecor":
        return Array.from({ length: 14 }, (_, i) => ({
          x: i % 2 === 0 ? 0.04 + Math.random() * 0.22 : 0.74 + Math.random() * 0.22,
          y: Math.random(), rFrac: 0.03 + Math.random() * 0.055, p: Math.random() * Math.PI * 2,
          c: i % 3 === 0 ? "255, 46, 147" : (i % 3 === 1 ? "34, 211, 238" : "248, 250, 252")
        }));
      default: return [];
    }
  });

  const s = {
    W: 1, H: 1, time: 0, lastTs: 0,
    speed: clamp(opts.speed ?? 1, 0.25, 3),
    dim: clamp(opts.dim ?? 18, 0, 80),
    mouseX: 0, mouseY: 0, targetMouseX: 0, targetMouseY: 0, tingBurst: 0,
    paused: Boolean(opts.paused), unmounted: false, preview: Boolean(opts.preview)
  };
  let rafId = null;
  let ro = null;

  function syncSize() {
    if (!canvas || s.unmounted) return;
    let w = 0, h = 0;
    try {
      const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : null;
      if (rect && rect.width > 0 && rect.height > 0) { w = Math.round(rect.width); h = Math.round(rect.height); }
    } catch {}
    if (!w || !h) {
      w = canvas.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 1280) || 1280;
      h = canvas.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 720) || 720;
    }
    w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    s.W = w; s.H = h;
  }
  syncSize();
  if (typeof ResizeObserver !== "undefined" && canvas && typeof canvas.getBoundingClientRect === "function") {
    try { ro = new ResizeObserver(() => syncSize()); ro.observe(canvas); } catch { ro = null; }
  }
  const onWinResize = () => syncSize();
  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("resize", onWinResize, { passive: true });
  }

  function renderFrame() {
    const { W, H, time: t } = s;
    const minDim = Math.min(W, H), maxR = Math.hypot(W, H) * 0.56;
    const px = s.mouseX * W * 0.012, py = s.mouseY * H * 0.012;

    fillGrad(ctx, W, H, bg[0], bg[1] || bg[0], bg[2]);
    if (bgImg) drawCoverImage(ctx, bgImg, W, H, t, px, py, { opacity: spec.bgImageOpacity ?? 0.94, scrim: spec.bgImageScrim ?? 0.12 });
    for (let i = 0; i < blooms.length; i++) {
      const b = blooms[i];
      radialBloom(ctx, (b.x ?? 0.5) * W + px * (b.px ?? 0.8), (b.y ?? 0.5) * H + py * (b.py ?? 0.8), (b.r ?? 0.4) * W, b.color);
    }
    if (vigAlpha > 0) drawEdgeVignette(ctx, W, H, vigRgb, vigAlpha);

    for (let li = 0; li < layers.length; li++) {
      const l = layers[li], pool = pools[li];
      switch (l.type) {
        case "web": {
          const r = maxR * (l.radius ?? 0.65);
          drawSilkWeb(ctx, (l.x ?? 0.88) * W + px * (l.px ?? 0.5), (l.y ?? 0.14) * H + py * (l.py ?? 0.5), r, l.spokes ?? 14, l.rings ?? 6, t * (l.rotSpeed ?? 0.022), l.stroke || "rgba(0,229,255,0.16)", l.pulseSpeed ? (t * maxR * l.pulseSpeed) % r : 0, l.pulseColor || null);
          break;
        }
        case "corners": {
          const pad = Math.max(12, minDim * 0.024), arm = Math.max(18, minDim * 0.04);
          ctx.save(); ctx.strokeStyle = l.color || "rgba(0,229,255,0.28)"; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad);
          ctx.moveTo(W - pad, H - pad - arm); ctx.lineTo(W - pad, H - pad); ctx.lineTo(W - pad - arm, H - pad);
          ctx.stroke(); ctx.restore();
          break;
        }
        case "halftone":
          drawHalftoneCorner(ctx, (l.x ?? 0.93) * W, (l.y ?? 0.11) * H, l.rgb || "255,46,147", minDim * (l.rFrac ?? 0.24), t + (l.phase ?? 0));
          break;
        case "gwenDecor": {
          for (let i = 0; i < pool.length; i++) {
            const sp = pool[i];
            radialBloom(ctx, sp.x * W + Math.sin(t * 0.45 + sp.p) * W * 0.014 + px * 0.35, sp.y * H + Math.cos(t * 0.38 + sp.p) * H * 0.016 + py * 0.35, sp.rFrac * W * 2.1, `rgba(${sp.c}, 0.17)`);
          }
          ctx.save(); ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
          ctx.strokeStyle = "rgba(255,46,147,0.28)";
          ctx.beginPath(); ctx.moveTo(0, H * 0.20); ctx.quadraticCurveTo(W * 0.14, H * 0.12 + py, W * 0.22, 0); ctx.stroke();
          ctx.strokeStyle = "rgba(34,211,238,0.26)";
          ctx.beginPath(); ctx.moveTo(W, H * 0.80); ctx.quadraticCurveTo(W * 0.86, H * 0.88 - py, W * 0.78, H); ctx.stroke();
          ctx.restore();
          break;
        }
        case "cape2099": {
          ctx.save();
          for (let side = 0; side < 2; side++) {
            const xEdge = side === 0 ? 0 : W, dir = side === 0 ? 1 : -1;
            ctx.strokeStyle = "rgba(255,30,66,0.20)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0014);
            for (let r = 0; r < 9; r++) {
              const yBase = H * (0.06 + r * 0.11);
              const span = W * (0.075 + (r % 3) * 0.025) + Math.sin(t * 1.4 + r + side) * (W * 0.012);
              ctx.beginPath(); ctx.moveTo(xEdge, yBase); ctx.lineTo(xEdge + dir * span, yBase + (side === 0 ? H * 0.036 : -H * 0.036)); ctx.stroke();
            }
            ctx.fillStyle = "rgba(255,30,66,0.36)";
            const tw = Math.max(8, W * 0.013), th = Math.max(3, minDim * 0.007);
            for (let k = 0; k < 5; k++) {
              const ty = H * (0.28 + k * 0.10) + py * 0.3;
              ctx.beginPath(); ctx.moveTo(xEdge, ty - th); ctx.lineTo(xEdge + dir * tw, ty); ctx.lineTo(xEdge, ty + th); ctx.closePath(); ctx.fill();
            }
          }
          ctx.strokeStyle = "rgba(255,30,66,0.44)"; ctx.lineWidth = Math.max(1, minDim * 0.0015);
          const beamSpan = W * 0.28;
          for (let i = 0; i < 6; i++) {
            const sh = (t * beamSpan * 0.22 + i * (beamSpan * 0.17)) % beamSpan;
            ctx.beginPath(); ctx.moveTo(W * 0.66 + sh * 0.55, 0); ctx.lineTo(W, H * 0.34 - sh * 0.25); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(0, H * 0.66 + sh * 0.25); ctx.lineTo(W * 0.34 - sh * 0.55, H); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "hoodie": {
          ctx.save();
          const step = Math.max(36, W * 0.06), off = (t * step * 0.45) % step;
          ctx.strokeStyle = "rgba(59,130,246,0.15)"; ctx.lineWidth = 1.1;
          for (let x = -H; x < W + H; x += step) { ctx.beginPath(); ctx.moveTo(x + off, 0); ctx.lineTo(x + off - H * 0.45, H); ctx.stroke(); }
          ctx.setLineDash([Math.max(4, minDim * 0.01), Math.max(3, minDim * 0.008)]);
          ctx.strokeStyle = "rgba(244,63,94,0.40)"; ctx.lineWidth = Math.max(1.2, minDim * 0.002);
          ctx.beginPath(); ctx.moveTo(0, H * 0.18); ctx.lineTo(W * 0.16, 0); ctx.moveTo(W, H * 0.82); ctx.lineTo(W * 0.84, H); ctx.stroke();
          ctx.setLineDash([]);
          const pad = Math.max(10, W * 0.016), bw = Math.max(4, W * 0.006), bgap = Math.max(8, W * 0.011), bh = Math.max(10, H * 0.022);
          for (let i = 0; i < 6; i++) {
            ctx.fillStyle = i % 2 ? "rgba(59,130,246,0.42)" : "rgba(244,63,94,0.38)";
            ctx.fillRect(pad + i * bgap, H - pad - bh, bw, bh);
          }
          const bSpan = W + W * 0.4, sweepX = ((t * bSpan * 0.12) % bSpan) - W * 0.2, beamW = Math.max(40, W * 0.075);
          const sg = ctx.createLinearGradient(sweepX - beamW * 0.7, 0, sweepX + beamW * 0.7, H * 0.5);
          sg.addColorStop(0, "rgba(37,99,235,0)"); sg.addColorStop(0.5, "rgba(59,130,246,0.18)"); sg.addColorStop(1, "rgba(244,63,94,0)");
          ctx.fillStyle = sg; ctx.beginPath(); ctx.moveTo(sweepX, 0); ctx.lineTo(sweepX + beamW, 0); ctx.lineTo(sweepX - H * 0.34 + beamW, H); ctx.lineTo(sweepX - H * 0.34, H); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
        case "noirLights": {
          ctx.save();
          const c1 = ctx.createRadialGradient(W * 0.86 + px * 0.3, -20, 8, W * 0.84, H * 0.35, H * 0.72);
          c1.addColorStop(0, "rgba(244,244,245,0.25)"); c1.addColorStop(0.45, "rgba(212,212,216,0.08)"); c1.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(W * 0.86, 0); ctx.lineTo(W * 0.62, H); ctx.lineTo(W * 1.05, H); ctx.closePath(); ctx.fill();
          const c2 = ctx.createRadialGradient(W * 0.14 - px * 0.2, -20, 8, W * 0.16, H * 0.32, H * 0.62);
          c2.addColorStop(0, "rgba(228,228,231,0.18)"); c2.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(W * 0.14, 0); ctx.lineTo(-W * 0.05, H); ctx.lineTo(W * 0.34, H); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "rgba(0,0,0,0.40)";
          const sMax = W * 0.08, sStep = Math.max(8, H * 0.02), sH = Math.max(2.5, H * 0.007);
          for (let st = 0; st < 5; st++) {
            const sw = Math.max(12, sMax - st * W * 0.01);
            ctx.fillRect(0, sStep + st * sStep, sw, sH);
            ctx.fillRect(W - sw, H - sStep * 5 + st * sStep, sw, sH);
          }
          for (let i = 0; i < 4; i++) radialBloom(ctx, ((i * W * 0.32 + t * W * 0.012) % (W * 1.3)) - W * 0.15, H * (0.78 + (i % 2) * 0.12), Math.max(55, W * 0.14), "rgba(212,212,216,0.07)");
          if (Math.sin(t * 9.7) > 0.82) {
            const sx = W * (0.08 + ((t * 0.37) % 0.14));
            ctx.strokeStyle = "rgba(244,244,245,0.16)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + 2, H); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "hex":
          drawHexGridEdges(ctx, W, H, l.rgb || "45,212,191", t * (l.speed ?? 1.2), l.edgeFrac ?? 0.30, l.alpha ?? 0.16);
          break;
        case "tendrils": {
          ctx.save(); ctx.lineCap = "round"; const cnt = l.count ?? 12;
          for (let i = 0; i < cnt; i++) {
            const fromLeft = i % 2 === 0, row = Math.floor(i / 2), y0 = (H / (cnt * 0.5 + 0.5)) * (row + 0.55);
            const reach = W * (0.08 + Math.sin(t * 1.15 + i * 1.7) * 0.03), sw1 = Math.cos(t * 1.35 + i * 1.3) * (H * 0.04), sw2 = Math.sin(t * 1.65 + i * 2.1) * (H * 0.03);
            const sx = fromLeft ? -14 : W + 14, c1x = fromLeft ? reach * 0.42 : W - reach * 0.42, c2x = fromLeft ? reach * 0.78 : W - reach * 0.78, ex = fromLeft ? reach : W - reach;
            const w = Math.max(5, minDim * 0.02 - (i % 3) * (minDim * 0.003));
            ctx.strokeStyle = l.outerColor || "rgba(82,82,91,0.28)"; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(sx, y0); ctx.bezierCurveTo(c1x, y0 + sw1, c2x, y0 - sw2, ex, y0 + sw1 * 0.2); ctx.stroke();
            ctx.strokeStyle = l.coreColor || "#030305"; ctx.lineWidth = w; ctx.stroke();
            ctx.strokeStyle = l.veinColor || "rgba(228,228,231,0.36)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0018); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "shockwaves": {
          ctx.save();
          const maxP = Math.max(W, H) * 0.42;
          for (let i = 0; i < 4; i++) {
            const rad = ((t * maxP * 0.1 + i * (maxP * 0.25)) % maxP);
            const alpha = Math.max(0, 1 - rad / maxP) * 0.26;
            ctx.strokeStyle = `rgba(248,250,252,${alpha.toFixed(3)})`; ctx.lineWidth = 1.8;
            ctx.beginPath(); ctx.arc(W * 0.86 + px * 0.3, H * 0.24 + py * 0.3, rad, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = `rgba(125,211,252,${(alpha * 0.85).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(W * 0.14 - px * 0.3, H * 0.78 - py * 0.3, rad * 0.82, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "cloakBands": {
          ctx.save();
          const bH = Math.max(18, H * 0.042), total = H + bH * 3.5;
          for (let i = 0; i < 3; i++) {
            const ry = ((t * total * 0.09 + i * (H / 3)) % total) - bH;
            const g = ctx.createLinearGradient(0, ry - bH, 0, ry + bH);
            g.addColorStop(0, "rgba(45,212,191,0)"); g.addColorStop(0.45, "rgba(45,212,191,0.15)");
            g.addColorStop(0.65, "rgba(56,189,248,0.10)"); g.addColorStop(1, "rgba(14,165,233,0)");
            ctx.fillStyle = g; ctx.fillRect(0, ry - bH, W, bH * 2);
            ctx.strokeStyle = "rgba(153,246,228,0.20)"; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "synthwave": {
          ctx.save();
          for (let i = 0; i < 6; i++) {
            const y = H * (0.12 + i * 0.15) + Math.sin(t * 0.9 + i) * (H * 0.014);
            const g = ctx.createLinearGradient(0, y, W, y);
            g.addColorStop(0, "rgba(168,85,247,0)");
            g.addColorStop(0.5, i % 2 ? "rgba(168,85,247,0.16)" : "rgba(236,72,153,0.14)");
            g.addColorStop(1, "rgba(236,72,153,0)");
            ctx.fillStyle = g; ctx.fillRect(0, y, W, 2);
          }
          if (Math.sin(t * 14) > 0.72) {
            const gy = ((Math.sin(t * 47.3) * 0.5 + 0.5) * H);
            ctx.fillStyle = "rgba(168,85,247,0.24)"; ctx.fillRect(0, gy, W * 0.25, 3);
            ctx.fillStyle = "rgba(74,222,128,0.22)"; ctx.fillRect(W * 0.75, gy + 5, W * 0.25, 2);
          }
          ctx.restore();
          break;
        }
        case "waldos": {
          ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round";
          [[0, H * 0.14, W * 0.11, H * 0.22, W * 0.19, H * 0.34], [0, H * 0.86, W * 0.10, H * 0.76, W * 0.18, H * 0.65], [W, H * 0.14, W * 0.89, H * 0.22, W * 0.81, H * 0.34], [W, H * 0.86, W * 0.90, H * 0.76, W * 0.82, H * 0.65]].forEach(([x0, y0, x1, y1, x2, y2], i) => {
            const jx = Math.sin(t * 1.2 + i) * (W * 0.006);
            ctx.strokeStyle = l.outerColor || "rgba(245,158,11,0.28)"; ctx.lineWidth = Math.max(3, minDim * 0.007);
            ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + jx, y1); ctx.lineTo(x2 + jx * 0.6, y2); ctx.stroke();
            ctx.strokeStyle = l.coreColor || "rgba(254,240,138,0.52)"; ctx.lineWidth = Math.max(1, minDim * 0.0022); ctx.stroke();
            ctx.fillStyle = l.jointColor || "rgba(220,38,38,0.72)"; ctx.beginPath(); ctx.arc(x1 + jx, y1, Math.max(2, minDim * 0.0036), 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          break;
        }
        case "reticle": {
          ctx.save(); ctx.translate(W * 0.5 + px * 0.35, H * 0.5 + py * 0.35);
          const R1 = minDim * 0.44; ctx.strokeStyle = l.color || "rgba(220,38,38,0.34)"; ctx.lineWidth = Math.max(1.2, minDim * 0.0022);
          ctx.beginPath(); ctx.arc(0, 0, R1, t * 0.24, t * 0.24 + Math.PI * 0.38); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, R1, t * 0.24 + Math.PI, t * 0.24 + Math.PI * 1.38); ctx.stroke();
          ctx.restore();
          break;
        }
        case "portal": {
          ctx.save(); ctx.translate((l.x ?? 0.87) * W + px * 0.45, (l.y ?? 0.48) * H + py * 0.45);
          const baseR = minDim * (l.rFrac ?? 0.075);
          for (let i = 0; i < 4; i++) {
            ctx.save(); ctx.rotate(t * (i % 2 ? 0.36 : -0.26));
            ctx.strokeStyle = i % 2 ? (l.c1 || "rgba(255,30,66,0.44)") : (l.c2 || "rgba(59,130,246,0.38)");
            ctx.lineWidth = i === 1 ? Math.max(1.5, minDim * 0.0024) : Math.max(1, minDim * 0.0014);
            ctx.setLineDash([Math.max(5, minDim * 0.014 + i * 5), Math.max(3, minDim * 0.008)]);
            ctx.beginPath(); ctx.arc(0, 0, baseR + i * (minDim * 0.044), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
          }
          ctx.setLineDash([]); ctx.restore();
          break;
        }
        case "coronaArcs": {
          const seed = Math.floor(t * 9), jBig = Math.max(6, minDim * 0.016), jMid = Math.max(4, minDim * 0.010);
          for (let k = 0; k < 2; k++) {
            const ax1 = k === 0 ? W * (0.76 + 0.04 * Math.sin(seed + k)) : W * 0.04, ay1 = k === 0 ? H * 0.02 : H * (0.70 + 0.05 * Math.cos(seed));
            const ax2 = k === 0 ? W * 0.96 : W * (0.24 + 0.04 * Math.sin(seed + 2)), ay2 = k === 0 ? H * (0.28 + 0.04 * Math.cos(seed)) : H * 0.98;
            drawLightningArc(ctx, ax1, ay1, ax2, ay2, 7, jBig, "rgba(251,146,60,0.36)", Math.max(2, minDim * 0.0032), false);
            drawLightningArc(ctx, ax1, ay1, ax2, ay2, 7, jMid, "rgba(253,224,71,0.72)", Math.max(0.9, minDim * 0.0014), false);
          }
          break;
        }
        case "lightning": {
          const jBig = Math.max(6, minDim * 0.016);
          if (Math.random() < (l.chance ?? 0.35)) {
            const side = Math.floor(Math.random() * 4);
            let x1, y1, x2, y2;
            if (side === 0) { x1 = Math.random() * W; y1 = 0; x2 = x1 + (Math.random() - 0.5) * W * 0.18; y2 = H * 0.18; }
            else if (side === 1) { x1 = W; y1 = Math.random() * H; x2 = W * 0.84; y2 = y1 + (Math.random() - 0.5) * H * 0.2; }
            else if (side === 2) { x1 = Math.random() * W; y1 = H; x2 = x1 + (Math.random() - 0.5) * W * 0.18; y2 = H * 0.82; }
            else { x1 = 0; y1 = Math.random() * H; x2 = W * 0.16; y2 = y1 + (Math.random() - 0.5) * H * 0.2; }
            drawLightningArc(ctx, x1, y1, x2, y2, 8, jBig, l.outerColor || "rgba(251,146,60,0.52)", Math.max(2.2, minDim * 0.004), true);
            drawLightningArc(ctx, x1, y1, x2, y2, 8, jBig * 0.7, l.coreColor || "rgba(253,224,71,0.92)", Math.max(1.0, minDim * 0.0018), false);
          }
          break;
        }
        case "radar": {
          const rgb = l.rgb || "34,197,94";
          ctx.save();
          const gStepX = Math.max(18, W * 0.025), gStepY = Math.max(20, H * 0.04);
          ctx.strokeStyle = `rgba(${rgb}, 0.08)`; ctx.lineWidth = 1;
          for (let x = 0; x < W * 0.24; x += gStepX) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let x = W; x > W * 0.76; x -= gStepX) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y < H; y += gStepY) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.18, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.82, y); ctx.lineTo(W, y); ctx.stroke(); }
          const rx = (l.x ?? 0.84) * W + px * 0.35, ry = (l.y ?? 0.32) * H + py * 0.35, rMax = Math.max(36, minDim * (l.rFrac ?? 0.18));
          for (let r = 1; r <= 4; r++) { ctx.strokeStyle = `rgba(${rgb}, ${(0.10 + r * 0.04).toFixed(2)})`; ctx.beginPath(); ctx.arc(rx, ry, (r / 4) * rMax, 0, Math.PI * 2); ctx.stroke(); }
          const sweep = t * 1.15, cone = ctx.createRadialGradient(rx, ry, 2, rx, ry, rMax);
          cone.addColorStop(0, `rgba(${rgb}, 0.36)`); cone.addColorStop(1, `rgba(${rgb}, 0.02)`);
          ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.arc(rx, ry, rMax, sweep - 0.55, sweep); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = l.beamColor || "rgba(134,239,172,0.75)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + Math.cos(sweep) * rMax, ry + Math.sin(sweep) * rMax); ctx.stroke();
          for (let b = 0; b < 3; b++) {
            const bAng = b * 2.1 + 0.5, bDist = rMax * (0.36 + b * 0.22), diff = (((sweep - bAng) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            if (diff < 2.2) {
              const pingA = (1 - diff / 2.2) * 0.88, bx = rx + Math.cos(bAng) * bDist, by = ry + Math.sin(bAng) * bDist, boxHalf = Math.max(4, minDim * 0.007);
              ctx.fillStyle = `rgba(134,239,172,${pingA.toFixed(2)})`; ctx.beginPath(); ctx.arc(bx, by, Math.max(2, minDim * 0.0032), 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = `rgba(${rgb},${(pingA * 0.65).toFixed(2)})`; ctx.strokeRect(bx - boxHalf, by - boxHalf, boxHalf * 2, boxHalf * 2);
            }
          }
          ctx.fillStyle = `rgba(${rgb}, 0.38)`; const barGap = Math.max(6, H * 0.015);
          for (let i = 0; i < 14; i++) { const bw = W * (0.006 + (Math.sin(t * 2.1 + i * 0.7) * 0.5 + 0.5) * 0.014); ctx.fillRect(W - W * 0.01 - bw, H * 0.60 + i * barGap, bw, 2); }
          ctx.restore();
          break;
        }
        case "sense": {
          const alertPulse = 0.5 + 0.5 * Math.sin(t * 3.8), boost = Math.min(1, s.tingBurst), maxCR = minDim * 0.28;
          ctx.save();
          [[0, 0, 0, Math.PI * 0.5], [W, 0, Math.PI * 0.5, Math.PI], [W, H, Math.PI, Math.PI * 1.5], [0, H, Math.PI * 1.5, Math.PI * 2]].forEach(([cx2, cy2, a0, a1], cIdx) => {
            for (let r = 0; r < 3; r++) {
              const rad = ((t * maxCR * 0.28 + r * maxCR * 0.31 + cIdx * maxCR * 0.1) % maxCR) + minDim * 0.03;
              const al = Math.max(0, 1 - rad / (maxCR + minDim * 0.04)) * (0.30 + boost * 0.30);
              ctx.strokeStyle = r % 2 === 0 ? `rgba(255,87,34,${al.toFixed(3)})` : `rgba(250,204,21,${(al * 0.88).toFixed(3)})`;
              ctx.lineWidth = Math.max(1.2, minDim * 0.002); ctx.beginPath();
              for (let st = 0; st <= 18; st++) {
                const ang = a0 + (a1 - a0) * (st / 18), rr = rad + Math.sin(ang * 14 + t * 5 + r) * (minDim * 0.007 + boost * minDim * 0.008);
                if (st === 0) ctx.moveTo(cx2 + Math.cos(ang) * rr, cy2 + Math.sin(ang) * rr); else ctx.lineTo(cx2 + Math.cos(ang) * rr, cy2 + Math.sin(ang) * rr);
              }
              ctx.stroke();
            }
          });
          const ting = Math.max(boost, alertPulse > 0.88 ? 0.48 : 0.16);
          ctx.strokeStyle = `rgba(250,204,21,${(ting * 0.85).toFixed(3)})`; ctx.lineWidth = Math.max(1.1, minDim * 0.0019);
          for (let i = 0; i < 6; i++) {
            const ang = -0.35 + (i / 5) * 0.7, ox = i < 3 ? W * 0.05 : W * 0.95, dir = i < 3 ? 1 : -1, oy = H * (0.20 + (i % 3) * 0.28), len = W * (0.045 + ting * 0.06);
            ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + dir * len * 0.35, oy + Math.sin(ang) * H * 0.02 - H * 0.012); ctx.lineTo(ox + dir * len * 0.65, oy + Math.sin(ang) * H * 0.02 + H * 0.010); ctx.lineTo(ox + dir * len, oy + Math.sin(ang) * H * 0.03); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "mandala": {
          const drawRing = (cx2, cy2, rad, dir) => {
            ctx.save(); ctx.translate(cx2, cy2); ctx.rotate(t * 0.14 * dir);
            ctx.strokeStyle = l.color || "rgba(234,179,8,0.32)"; ctx.lineWidth = Math.max(1, minDim * 0.0014);
            ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2); ctx.stroke();
            for (let sq = 0; sq < 2; sq++) { ctx.save(); ctx.rotate(sq * Math.PI * 0.25); const side = rad * 0.84 * Math.SQRT2; ctx.strokeRect(-side * 0.5, -side * 0.5, side, side); ctx.restore(); }
            ctx.strokeStyle = "rgba(234,179,8,0.42)";
            for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * rad * 0.86, Math.sin(a) * rad * 0.86); ctx.lineTo(Math.cos(a) * rad * 0.98, Math.sin(a) * rad * 0.98); ctx.stroke(); }
            ctx.restore();
          };
          drawRing(W * 0.87 + px * 0.4, H * 0.24 + py * 0.4, minDim * 0.16, 1);
          drawRing(W * 0.12 - px * 0.3, H * 0.82 - py * 0.3, minDim * 0.125, -1.2);
          ctx.save();
          const x1 = W * 0.015, x2 = W * 0.036, x3 = W * 0.025, x4 = W * 0.046;
          ctx.strokeStyle = "rgba(234,179,8,0.26)"; ctx.lineWidth = Math.max(0.9, minDim * 0.0013);
          ctx.beginPath();
          ctx.moveTo(x1, H * 0.12); ctx.lineTo(x1, H * 0.34); ctx.lineTo(x2, H * 0.40); ctx.lineTo(x2, H * 0.62);
          ctx.moveTo(x3, H * 0.16); ctx.lineTo(x3, H * 0.30); ctx.lineTo(x4, H * 0.36);
          ctx.moveTo(W - x1, H * 0.88); ctx.lineTo(W - x1, H * 0.60); ctx.lineTo(W - x2, H * 0.54);
          ctx.moveTo(W - x3, H * 0.82); ctx.lineTo(W - x3, H * 0.65); ctx.lineTo(W - x4, H * 0.59);
          ctx.stroke();
          ctx.fillStyle = "rgba(254,240,138,0.50)"; const nr = Math.max(1.6, minDim * 0.0026);
          [[x2, H * 0.62], [x4, H * 0.36], [W - x2, H * 0.54], [W - x4, H * 0.59]].forEach(([nx, ny]) => { ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill(); });
          ctx.restore();
          break;
        }
        case "circuit": {
          ctx.save(); const mx = Math.max(8, W * 0.014), ix = Math.max(20, W * 0.038);
          const rails = [
            [[mx, H * 0.08], [mx, H * 0.36], [ix, H * 0.42], [ix, H * 0.74], [mx, H * 0.80], [mx, H * 0.94]],
            [[W - mx, H * 0.06], [W - mx, H * 0.26], [W - ix, H * 0.33], [W - ix, H * 0.68], [W - mx, H * 0.75], [W - mx, H * 0.94]],
            [[W * 0.08, mx], [W * 0.28, mx], [W * 0.32, ix], [W * 0.44, ix]],
            [[W * 0.92, H - mx], [W * 0.72, H - mx], [W * 0.68, H - ix], [W * 0.56, H - ix]]
          ];
          rails.forEach((pts, rIdx) => {
            ctx.strokeStyle = l.color || "rgba(74,222,128,0.28)"; ctx.lineWidth = Math.max(1.1, minDim * 0.0016);
            ctx.beginPath(); pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))); ctx.stroke();
            const prog = ((t * 0.45 + rIdx * 0.27) % 1) * (pts.length - 1), seg = Math.floor(prog), frac = prog - seg, p0 = pts[seg], p1 = pts[Math.min(pts.length - 1, seg + 1)];
            const lx = p0[0] + (p1[0] - p0[0]) * frac, ly = p0[1] + (p1[1] - p0[1]) * frac;
            radialBloom(ctx, lx, ly, Math.max(10, minDim * 0.028), l.pulseColor || "rgba(74,222,128,0.56)");
            ctx.fillStyle = "#dcfce7"; ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.8, minDim * 0.0028), 0, Math.PI * 2); ctx.fill();
          });
          const maxRing = minDim * 0.21, cOff = Math.max(16, minDim * 0.04);
          for (let i = 0; i < 3; i++) {
            const sr = ((t * maxRing * 0.24 + i * (maxRing * 0.33)) % maxRing), sa = Math.max(0, 1 - sr / maxRing) * 0.24;
            ctx.strokeStyle = `rgba(74,222,128,${sa.toFixed(3)})`; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(W - cOff, cOff, sr, Math.PI * 0.5, Math.PI); ctx.stroke();
            ctx.beginPath(); ctx.arc(cOff, H - cOff, sr, Math.PI * 1.5, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "blueprint": {
          ctx.save(); ctx.strokeStyle = l.color || "rgba(148,163,184,0.08)"; ctx.lineWidth = 1;
          const gStep = Math.max(18, minDim * 0.04);
          for (let x = 0; x <= W; x += gStep) { if (x > W * 0.25 && x < W * 0.75) continue; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y <= H; y += gStep) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.24, y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W * 0.76, y); ctx.lineTo(W, y); ctx.stroke(); }
          ctx.strokeStyle = "rgba(148,163,184,0.26)"; const tickStep = Math.max(10, W * 0.012);
          for (let i = 0; i * tickStep < W; i++) {
            const x = i * tickStep; if (x < W * 0.03 || x > W * 0.97 || (x > W * 0.30 && x < W * 0.70)) continue;
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, i % 5 === 0 ? Math.max(6, H * 0.013) : Math.max(3, H * 0.006)); ctx.stroke();
          }
          const bx = W * 0.85 + px * 0.35, by = H * 0.26 + py * 0.35;
          ctx.strokeStyle = "rgba(148,163,184,0.32)"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(bx, by, minDim * 0.095, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(bx, by, minDim * 0.128, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
          ctx.beginPath(); ctx.moveTo(bx - minDim * 0.15, by); ctx.lineTo(bx + minDim * 0.15, by); ctx.moveTo(bx, by - minDim * 0.15); ctx.lineTo(bx, by + minDim * 0.15); ctx.stroke();
          ctx.fillStyle = "rgba(148,163,184,0.36)"; const pGap = Math.max(6, H * 0.014);
          for (let i = 0; i < 12; i++) { const psi = W * (0.012 + (Math.sin(t * 1.6 + i * 0.5) * 0.5 + 0.5) * 0.025); ctx.fillRect(W - W * 0.014 - psi, H * 0.62 + i * pGap, psi, 2.5); }
          ctx.restore();
          break;
        }
        case "claws": {
          const pulse = 0.26 + 0.44 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.2), 3);
          ctx.save(); ctx.lineCap = "round";
          for (let k = 0; k < 3; k++) {
            ctx.strokeStyle = `rgba(${l.rgb1 || "236,72,153"}, ${pulse.toFixed(3)})`; ctx.lineWidth = Math.max(1.5, minDim * 0.003);
            ctx.beginPath(); ctx.moveTo(W * 0.97 - k * W * 0.014, H * 0.12 + k * H * 0.018); ctx.lineTo(W * 0.82 - k * W * 0.014, H * 0.42 + k * H * 0.018); ctx.stroke();
            ctx.strokeStyle = `rgba(255,255,255,${(pulse * 0.65).toFixed(3)})`; ctx.lineWidth = Math.max(0.7, minDim * 0.001); ctx.stroke();
            ctx.strokeStyle = `rgba(${l.rgb2 || "168,85,247"}, ${pulse.toFixed(3)})`; ctx.lineWidth = Math.max(1.5, minDim * 0.003);
            ctx.beginPath(); ctx.moveTo(W * 0.03 + k * W * 0.014, H * 0.88 - k * H * 0.018); ctx.lineTo(W * 0.18 + k * W * 0.014, H * 0.58 - k * H * 0.018); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "armorRibs": {
          ctx.save(); ctx.strokeStyle = "rgba(147,197,253,0.24)"; ctx.lineWidth = 1.4;
          for (let i = 0; i < 4; i++) {
            const dy = H * (0.20 + i * 0.18);
            ctx.beginPath(); ctx.moveTo(0, dy); ctx.quadraticCurveTo(W * 0.12, dy - H * 0.024, W * 0.22, dy + H * 0.008); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(W, dy); ctx.quadraticCurveTo(W * 0.88, dy + H * 0.024, W * 0.78, dy - H * 0.008); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "speedLines": {
          ctx.save(); ctx.lineCap = "round"; const laneW = W * 0.28;
          for (let i = 0; i < pool.length; i++) {
            const p = pool[i]; p.x = (p.x + p.sp * s.speed) % 1.4;
            const sx = p.side === 0 ? (p.x - 0.2) * laneW : W - laneW + (p.x - 0.2) * laneW, sy = p.y * H + py * 0.5, len = p.lenFrac * W;
            const g = ctx.createLinearGradient(sx, sy, sx + len, sy - len * 0.08);
            g.addColorStop(0, `rgba(${l.rgb || "96,165,250"}, 0)`);
            g.addColorStop(0.65, `rgba(${l.rgb || "96,165,250"}, ${p.a.toFixed(2)})`);
            g.addColorStop(1, `rgba(224,242,254,${Math.min(1, p.a * 1.25).toFixed(2)})`);
            ctx.strokeStyle = g; ctx.lineWidth = p.w; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + len, sy - len * 0.08); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "skyline": {
          ctx.save();
          [[0, 0.06, 0.34, "236,72,153"], [0.06, 0.05, 0.48, "6,182,212"], [0.11, 0.045, 0.28, "236,72,153"], [0.85, 0.045, 0.30, "6,182,212"], [0.895, 0.05, 0.46, "236,72,153"], [0.945, 0.055, 0.36, "6,182,212"]].forEach(([x, w, h, col], i) => {
            const bx = x * W, bw = w * W, bh = h * H;
            ctx.fillStyle = "rgba(6,5,16,0.72)"; ctx.fillRect(bx, H - bh, bw, bh);
            ctx.fillStyle = `rgba(${col},${(0.22 + 0.12 * Math.sin(t * 2 + i)).toFixed(2)})`;
            ctx.fillRect(bx + bw * 0.22, H - bh + H * 0.03, Math.max(2, bw * 0.12), bh * 0.55);
          });
          for (let i = 0; i < 14; i++) radialBloom(ctx, ((i * 0.143 + 0.05) % 1) * W, H * (0.58 + (i % 4) * 0.09) + Math.sin(t * 0.55 + i) * (H * 0.01), Math.max(12, W * (0.02 + (i % 3) * 0.012)), i % 2 ? "rgba(236,72,153,0.15)" : "rgba(6,182,212,0.15)");
          ctx.restore();
          break;
        }
        case "pondDecor": {
          ctx.save();
          [[0.07, 0.16, 0.042, 0.4], [0.13, 0.22, 0.028, 1.9], [0.91, 0.78, 0.048, 2.5], [0.85, 0.85, 0.032, 4.1]].forEach(([x, y, r, rot]) => {
            const pr = r * minDim; ctx.fillStyle = "rgba(6,78,59,0.56)"; ctx.strokeStyle = "rgba(52,211,153,0.22)"; ctx.lineWidth = 1.1;
            ctx.beginPath(); ctx.moveTo(x * W, y * H); ctx.arc(x * W, y * H, pr, rot + 0.22, rot + Math.PI * 2 - 0.22); ctx.closePath(); ctx.fill(); ctx.stroke();
          });
          const maxRip = Math.max(60, minDim * 0.34); ctx.strokeStyle = "rgba(52,211,153,0.16)"; ctx.lineWidth = 1.2;
          for (let r = 0; r < 5; r++) { const rad = ((t * maxRip * 0.1 + r * (maxRip * 0.24)) % maxRip); ctx.globalAlpha = Math.max(0, 1 - rad / maxRip) * 0.44; ctx.beginPath(); ctx.arc(W * (0.14 + r * 0.19), H * (0.22 + (r % 2) * 0.52), rad, 0, Math.PI * 2); ctx.stroke(); }
          ctx.globalAlpha = 1; ctx.restore();
          break;
        }
        case "forestTrunks": {
          ctx.save(); ctx.fillStyle = "rgba(3,10,6,0.55)";
          [0.02, 0.08, 0.91, 0.96].forEach((tx) => ctx.fillRect(tx * W, 0, Math.max(8, W * 0.018), H));
          ctx.restore();
          break;
        }
        case "sunbeams": {
          ctx.save();
          for (let b = 0; b < 3; b++) {
            const bx = W * (0.16 + b * 0.34) + Math.sin(t * 0.3 + b) * (W * 0.02);
            const bgG = ctx.createLinearGradient(bx, 0, bx + W * 0.08, H * 0.8);
            bgG.addColorStop(0, "rgba(56,189,248,0.10)"); bgG.addColorStop(1, "rgba(56,189,248,0)");
            ctx.fillStyle = bgG; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + W * 0.06, 0); ctx.lineTo(bx + W * 0.15, H); ctx.lineTo(bx + W * 0.05, H); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sakuraBranch": {
          ctx.save(); ctx.strokeStyle = "rgba(20,6,22,0.65)"; ctx.lineWidth = Math.max(3, minDim * 0.008); ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.16); ctx.quadraticCurveTo(W * 0.89, H * 0.21, W * 0.82, H * 0.13);
          ctx.moveTo(W * 0.90, H * 0.18); ctx.quadraticCurveTo(W * 0.86, H * 0.25, W * 0.79, H * 0.26); ctx.stroke();
          ctx.restore();
          break;
        }
        case "rain": {
          ctx.save(); ctx.lineCap = "round"; const slant = l.slant ?? 0.16;
          for (let i = 0; i < pool.length; i++) {
            const d = pool[i]; d.y = (d.y + d.sp * s.speed) % 1; d.x = (d.x - d.sp * slant * s.speed + 1) % 1;
            const len = d.lenFrac * H; ctx.strokeStyle = d.c; ctx.lineWidth = d.depth > 0.8 ? 1.35 : 0.85;
            ctx.beginPath(); ctx.moveTo(d.x * W, d.y * H); ctx.lineTo(d.x * W - len * slant, d.y * H + len); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "grain": {
          for (let i = 0; i < pool.length; i++) {
            const g = pool[i]; ctx.fillStyle = `rgba(244,244,245,${g.a.toFixed(3)})`;
            ctx.fillRect(((g.x + Math.sin(t * 23 + i * 7.1) * 0.5 + 1) % 1) * W, ((g.y + Math.cos(t * 19 + i * 5.3) * 0.5 + 1) % 1) * H, 1.5, 1.5);
          }
          break;
        }
        case "stars": {
          const scaleS = Math.max(0.65, Math.min(1.15, minDim / 780));
          for (let i = 0; i < pool.length; i++) {
            const st = pool[i]; ctx.fillStyle = st.c; ctx.globalAlpha = 0.2 + 0.72 * Math.abs(Math.sin(t * 1.35 + st.p));
            ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.s * scaleS, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          break;
        }
        case "shoots": {
          for (let i = 0; i < pool.length; i++) {
            const sh = pool[i]; sh.life += 0.016 * s.speed;
            if (sh.life > 4.6) { sh.life = 0; sh.x = Math.random() * 0.72; sh.y = Math.random() * 0.34; }
            if (sh.life < 0.78) {
              const sx = (sh.x + sh.life * 0.36) * W, sy = (sh.y + sh.life * 0.16) * H;
              const g = ctx.createLinearGradient(sx, sy, sx - W * 0.08, sy - H * 0.06);
              g.addColorStop(0, "rgba(255,255,255,0.92)"); g.addColorStop(1, "rgba(192,132,252,0)");
              ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - W * 0.08, sy - H * 0.06); ctx.stroke();
            }
          }
          break;
        }
        case "moon": {
          const mx = (l.x ?? 0.84) * W + px * 0.3, my = (l.y ?? 0.20) * H + py * 0.3, moonR = Math.max(14, minDim * 0.045);
          radialBloom(ctx, mx, my, moonR * 5.8, "rgba(252,211,77,0.24)");
          radialBloom(ctx, mx, my, moonR * 2.4, "rgba(254,240,138,0.20)");
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(mx, my, moonR, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = bg[0]; ctx.beginPath(); ctx.arc(mx + moonR * 0.4, my - moonR * 0.24, moonR * 0.89, 0, Math.PI * 2); ctx.fill();
          break;
        }

        case "snowflakes": {
          const cnt = l.count ?? 56;
          const sPool = pool || (pools[li] = []);
          if (!sPool.length) {
            for (let i = 0; i < cnt; i++) {
              sPool.push({
                x: Math.random(), y: Math.random(),
                r: 4.5 + Math.random() * 9.5,
                vy: 0.00055 + Math.random() * 0.00125,
                vx: (Math.random() - 0.5) * 0.00032,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.018,
                sway: Math.random() * Math.PI * 2,
                alpha: 0.45 + Math.random() * 0.50
              });
            }
          }
          const snowSc = Math.max(0.28, Math.min(1.0, minDim / 780));
          const stepMul = (s.step || 1) * s.speed;
          ctx.save();
          for (let i = 0; i < sPool.length; i++) {
            const f = sPool[i];
            f.y += f.vy * stepMul;
            f.x += (f.vx + Math.sin(t * 1.05 + f.sway) * 0.00024) * stepMul;
            f.rot += f.vr * stepMul;
            if (f.y > 1.06) { f.y = -0.06; f.x = Math.random(); }
            if (f.x < -0.06) f.x = 1.06;
            if (f.x > 1.06) f.x = -0.06;
            const fx = f.x * W + px * 0.4, fy = f.y * H + py * 0.4;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(f.rot);
            const fr = f.r * snowSc;
            ctx.globalAlpha = f.alpha;
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = Math.max(0.65, snowSc * 1.15) * Math.max(1, fr * 0.14);
            ctx.lineCap = "round";
            for (let b = 0; b < 6; b++) {
              ctx.rotate(Math.PI / 3);
              ctx.beginPath();
              ctx.moveTo(0, 0); ctx.lineTo(0, -fr);
              ctx.moveTo(0, -fr * 0.58); ctx.lineTo(fr * 0.28, -fr * 0.80);
              ctx.moveTo(0, -fr * 0.58); ctx.lineTo(-fr * 0.28, -fr * 0.80);
              ctx.stroke();
            }
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "winterScene": {
          // Arctic Aurora Ribbons + Frosted Mountain Silhouette + Snowbank
          const sc = Math.max(0.36, Math.min(1.2, minDim / 640));
          ctx.save();
          // Soft Aurora Ribbons across top
          for (let r = 0; r < 2; r++) {
            const ag = ctx.createLinearGradient(0, H * 0.05, W, H * 0.36);
            ag.addColorStop(0, "rgba(56, 189, 248, 0)");
            ag.addColorStop(0.32, r === 0 ? "rgba(56, 189, 248, 0.16)" : "rgba(129, 140, 248, 0.14)");
            ag.addColorStop(0.68, r === 0 ? "rgba(45, 212, 191, 0.18)" : "rgba(186, 230, 253, 0.15)");
            ag.addColorStop(1, "rgba(56, 189, 248, 0)");
            ctx.fillStyle = ag;
            ctx.beginPath();
            ctx.moveTo(0, H * (0.16 + r * 0.08));
            for (let x = 0; x <= W; x += Math.max(24, W / 20)) {
              const y = H * (0.14 + r * 0.08) + Math.sin(x * 0.006 + t * (0.7 + r * 0.3) + r * 2) * (24 * sc);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H * (0.34 + r * 0.08));
            ctx.lineTo(0, H * (0.34 + r * 0.08));
            ctx.closePath();
            ctx.fill();
          }
          // Snow-capped arctic mountain peaks along bottom
          ctx.fillStyle = "rgba(15, 29, 54, 0.82)";
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.lineTo(0, H * 0.82);
          ctx.lineTo(W * 0.16, H * 0.68);
          ctx.lineTo(W * 0.32, H * 0.80);
          ctx.lineTo(W * 0.54, H * 0.64);
          ctx.lineTo(W * 0.74, H * 0.78);
          ctx.lineTo(W * 0.90, H * 0.66);
          ctx.lineTo(W, H * 0.76);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          // Snowbank edge glow
          const sg = ctx.createLinearGradient(0, H * 0.86, 0, H);
          sg.addColorStop(0, "rgba(224, 242, 254, 0.22)");
          sg.addColorStop(1, "rgba(186, 230, 253, 0.38)");
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.quadraticCurveTo(W * 0.28, H * 0.86, W * 0.55, H * 0.92);
          ctx.quadraticCurveTo(W * 0.82, H * 0.97, W, H * 0.88);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          break;
        }

        case "christmasTree": {
          // Full Christmas Scene: Top Fairy String Lights + Snowbank + Detailed 4-Tier Tree + Cute Snowman + Gifts
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          ctx.save();
          // 1) Festive String Lights draped across top edge
          ctx.strokeStyle = "rgba(255, 255, 255, 0.28)";
          ctx.lineWidth = Math.max(1, 1.5 * sc);
          ctx.beginPath();
          ctx.moveTo(0, H * 0.04);
          ctx.quadraticCurveTo(W * 0.25, H * 0.12, W * 0.5, H * 0.05);
          ctx.quadraticCurveTo(W * 0.75, H * 0.12, W, H * 0.04);
          ctx.stroke();
          const bulbColors = ["#ef4444", "#facc15", "#22c55e", "#38bdf8", "#f472b6"];
          const bulbCount = 13;
          for (let b = 0; b < bulbCount; b++) {
            const u = (b + 0.5) / bulbCount;
            const bx = u * W;
            const seg = u < 0.5 ? u * 2 : (u - 0.5) * 2;
            const sag = Math.sin(seg * Math.PI) * (H * 0.055);
            const by = H * 0.045 + sag;
            const tw = 0.55 + 0.45 * Math.sin(t * 3.8 + b * 1.1);
            const bc = bulbColors[b % bulbColors.length];
            radialBloom(ctx, bx, by, 14 * sc * tw, bc);
            ctx.fillStyle = bc;
            ctx.beginPath(); ctx.arc(bx, by, 3.2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // 2) Snowy ground hill along bottom
          const snowG = ctx.createLinearGradient(0, H * 0.88, 0, H);
          snowG.addColorStop(0, "rgba(241, 245, 249, 0.28)");
          snowG.addColorStop(1, "rgba(226, 232, 240, 0.46)");
          ctx.fillStyle = snowG;
          ctx.beginPath();
          ctx.moveTo(0, H);
          ctx.quadraticCurveTo(W * 0.25, H * 0.89, W * 0.58, H * 0.94);
          ctx.quadraticCurveTo(W * 0.84, H * 0.90, W, H * 0.93);
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();
          // 3) Cute Snowman on Bottom-Left
          const smx = W * 0.14, smy = H * 0.90;
          ctx.fillStyle = "rgba(248, 250, 252, 0.92)";
          ctx.beginPath(); ctx.arc(smx, smy - 12 * sc, 18 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(smx, smy - 36 * sc, 12.5 * sc, 0, Math.PI * 2); ctx.fill();
          // Red scarf
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(smx - 11 * sc, smy - 26 * sc, 22 * sc, 4.5 * sc);
          ctx.fillRect(smx + 4 * sc, smy - 23 * sc, 4.5 * sc, 11 * sc);
          // Carrot nose & eyes
          ctx.fillStyle = "#0f172a";
          ctx.beginPath(); ctx.arc(smx - 4 * sc, smy - 39 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.arc(smx + 4 * sc, smy - 39 * sc, 1.8 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.moveTo(smx, smy - 36 * sc); ctx.lineTo(smx + 9 * sc, smy - 34 * sc); ctx.lineTo(smx, smy - 32.5 * sc); ctx.closePath(); ctx.fill();
          // 4) Detailed 4-Tier Evergreen Christmas Tree on Right
          const cx = W * (l.x ?? 0.84);
          const baseY = H * (l.y ?? 0.94);
          const treeH = Math.min(H * 0.62, 340 * sc);
          const maxW = treeH * 0.56;
          radialBloom(ctx, cx, baseY - treeH * 0.52, treeH * 0.65, "rgba(250, 204, 21, 0.14)");
          ctx.fillStyle = "#5c3419";
          ctx.fillRect(cx - maxW * 0.11, baseY - treeH * 0.12, maxW * 0.22, treeH * 0.12);
          const tiers = 4;
          for (let i = 0; i < tiers; i++) {
            const frac = i / tiers;
            const ty = baseY - treeH * (0.10 + frac * 0.72);
            const topY = ty - treeH * (0.34 - frac * 0.04);
            const halfW = maxW * (0.54 - frac * 0.115);
            const grad = ctx.createLinearGradient(cx - halfW, topY, cx + halfW, ty);
            grad.addColorStop(0, "#14532d"); grad.addColorStop(0.5, "#15803d"); grad.addColorStop(1, "#052e16");
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.moveTo(cx, topY); ctx.lineTo(cx + halfW, ty);
            ctx.quadraticCurveTo(cx, ty + 8 * sc, cx - halfW, ty);
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle = "rgba(241, 245, 249, 0.82)";
            ctx.lineWidth = Math.max(1.5, 2.8 * sc);
            ctx.beginPath(); ctx.moveTo(cx - halfW * 0.90, ty - 2 * sc); ctx.quadraticCurveTo(cx, ty + 6 * sc, cx + halfW * 0.90, ty - 2 * sc); ctx.stroke();
          }
          // Glowing Golden Star at top
          const starY = baseY - treeH * 0.92;
          const starR = 15 * sc;
          radialBloom(ctx, cx, starY, starR * 3.4, "rgba(250, 204, 21, 0.55)");
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          for (let p = 0; p < 10; p++) {
            const r = p % 2 === 0 ? starR : starR * 0.44;
            const a = -Math.PI / 2 + (p * Math.PI) / 5;
            if (p === 0) ctx.moveTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r);
            else ctx.lineTo(cx + Math.cos(a) * r, starY + Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
          // Ornaments
          const bulbs = [[-0.22,0.22,"#ef4444"],[0.18,0.25,"#facc15"],[0.0,0.34,"#38bdf8"],[-0.26,0.44,"#facc15"],[0.24,0.48,"#ef4444"],[-0.12,0.58,"#4ade80"],[0.15,0.62,"#f472b6"],[-0.08,0.74,"#fde047"],[0.10,0.78,"#ef4444"]];
          bulbs.forEach(([ox, oy, col], idx) => {
            const bx = cx + ox * maxW, by = baseY - treeH * oy;
            const tw = 0.55 + 0.45 * Math.sin(t * 3.5 + idx * 1.3);
            radialBloom(ctx, bx, by, 10 * sc * tw, col);
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(bx, by, 3.6 * sc, 0, Math.PI * 2); ctx.fill();
          });
          // Wrapped Gifts
          const gx = cx - maxW * 0.34, gy = baseY - 18 * sc;
          ctx.fillStyle = "#dc2626"; ctx.fillRect(gx, gy, 24 * sc, 18 * sc);
          ctx.fillStyle = "#facc15"; ctx.fillRect(gx + 10 * sc, gy, 4 * sc, 18 * sc); ctx.fillRect(gx, gy + 7 * sc, 24 * sc, 4 * sc);
          const g2x = cx + maxW * 0.14, g2y = baseY - 15 * sc;
          ctx.fillStyle = "#2563eb"; ctx.fillRect(g2x, g2y, 20 * sc, 15 * sc);
          ctx.fillStyle = "#f8fafc"; ctx.fillRect(g2x + 8.5 * sc, g2y, 3 * sc, 15 * sc);
          ctx.restore();
          break;
        }

        case "tetScene": {
          // Authentic Vietnamese Tet: 5-Petal Golden Mai Blossoms + Swaying Red Lanterns + Floating Bao Li Xi + Fireworks (ZERO Mandala!)
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 26; i++) {
              pool.push({
                kind: i < 20 ? "mai" : "lixi",
                x: Math.random(), y: Math.random(),
                vy: 0.00045 + Math.random() * 0.0008,
                vx: (Math.random() - 0.5) * 0.0003,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.018,
                s: 0.75 + Math.random() * 0.65,
                phase: Math.random() * Math.PI * 2
              });
            }
          }
          ctx.save();
          // Subtle golden firework bursts in upper sky
          const fwPos = [[W * 0.24, H * 0.24, 0], [W * 0.62, H * 0.20, 1.8]];
          fwPos.forEach(([fx, fy, off]) => {
            const cyc = (t * 0.45 + off) % 2.4;
            if (cyc < 1.6) {
              const p = cyc / 1.6;
              const rad = (18 + p * 68) * sc;
              const a = Math.max(0, 1 - p);
              ctx.strokeStyle = `rgba(253, 224, 71, ${(a * 0.55).toFixed(3)})`;
              ctx.lineWidth = 1.6 * sc;
              for (let k = 0; k < 12; k++) {
                const ang = (k * Math.PI * 2) / 12;
                ctx.beginPath();
                ctx.moveTo(fx + Math.cos(ang) * rad * 0.45, fy + Math.sin(ang) * rad * 0.45);
                ctx.lineTo(fx + Math.cos(ang) * rad, fy + Math.sin(ang) * rad);
                ctx.stroke();
              }
            }
          });
          // Swaying Red Vietnamese Tet Lanterns on Right
          [[W * 0.82, H * 0.02, 1.0, 0], [W * 0.91, H * 0.02, 0.76, 1.6]].forEach(([lx, ly, ls, ph]) => {
            const sway = Math.sin(t * 1.4 + ph) * 0.07;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(sway);
            const cord = 34 * sc * ls, rw = 26 * sc * ls, rh = 34 * sc * ls;
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, cord); ctx.stroke();
            radialBloom(ctx, 0, cord + rh * 0.5, rw * 3.0, "rgba(245, 158, 11, 0.30)");
            const lg = ctx.createRadialGradient(-rw * 0.2, cord + rh * 0.35, 2, 0, cord + rh * 0.5, rh);
            lg.addColorStop(0, "#fde047"); lg.addColorStop(0.35, "#ef4444"); lg.addColorStop(1, "#7f1d1d");
            ctx.fillStyle = lg;
            ctx.beginPath(); ctx.ellipse(0, cord + rh * 0.5, rw, rh * 0.55, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15";
            ctx.fillRect(-rw * 0.44, cord - 3 * sc, rw * 0.88, 6 * sc);
            ctx.fillRect(-rw * 0.38, cord + rh - 2 * sc, rw * 0.76, 5 * sc);
            ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 1.6 * sc;
            for (let k = -2; k <= 2; k++) {
              ctx.beginPath(); ctx.moveTo(k * 3 * sc * ls, cord + rh + 3 * sc);
              ctx.lineTo(k * 4.2 * sc * ls, cord + rh + 24 * sc * ls); ctx.stroke();
            }
            ctx.restore();
          });
          // Falling 5-Petal Golden Mai Blossoms + Cute Red Bao Li Xi
          for (const it of pool) {
            it.y += it.vy * (s.step || 1) * s.speed;
            it.x += (it.vx + Math.sin(t + it.phase) * 0.0002) * (s.step || 1) * s.speed;
            it.rot += it.vr * (s.step || 1) * s.speed;
            if (it.y > 1.08) { it.y = -0.06; it.x = Math.random(); }
            if (it.x < -0.06) it.x = 1.06;
            if (it.x > 1.06) it.x = -0.06;
            const px2 = it.x * W, py2 = it.y * H;
            ctx.save();
            ctx.translate(px2, py2);
            ctx.rotate(it.rot);
            if (it.kind === "mai") {
              const r = 6.2 * sc * it.s;
              ctx.fillStyle = "#facc15";
              for (let p = 0; p < 5; p++) {
                const a = (p * Math.PI * 2) / 5;
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.45, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.fillStyle = "#dc2626";
              ctx.beginPath(); ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2); ctx.fill();
            } else {
              // Cute Red Bao Li Xi (Lucky Envelope)
              const bw = 14 * sc * it.s, bh = 20 * sc * it.s;
              ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.3 * sc;
              ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 3 * sc); ctx.fill(); ctx.stroke();
              ctx.fillStyle = "#facc15";
              ctx.beginPath(); ctx.arc(0, -bh * 0.08, 3.2 * sc * it.s, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "midAutumnDecor": {
          // Big Glowing Full Moon + Vietnamese Star Lantern (Den Ong Sao) + Rising Sky Lanterns
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 12; i++) {
              pool.push({ x: Math.random(), y: Math.random(), s: 0.65 + Math.random() * 0.65, vy: 0.00032 + Math.random() * 0.0005, ph: Math.random() * Math.PI * 2 });
            }
          }
          ctx.save();
          // Big Golden Full Moon top-left
          const mx = W * 0.18, my = H * 0.24, mr = 42 * sc;
          radialBloom(ctx, mx, my, mr * 3.8, "rgba(251, 191, 36, 0.28)");
          const mg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, 2, mx, my, mr);
          mg.addColorStop(0, "#fef9c3"); mg.addColorStop(0.75, "#fde047"); mg.addColorStop(1, "#f59e0b");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Rising Sky Lanterns
          for (const sl of pool) {
            sl.y -= sl.vy * (s.step || 1) * s.speed;
            sl.x += Math.sin(t * 0.9 + sl.ph) * 0.00018 * (s.step || 1) * s.speed;
            if (sl.y < -0.1) { sl.y = 1.1; sl.x = Math.random(); }
            const sx = sl.x * W, sy = sl.y * H, sw = 12 * sc * sl.s, sh = 17 * sc * sl.s;
            radialBloom(ctx, sx, sy, sw * 2.5, "rgba(251, 146, 60, 0.22)");
            ctx.fillStyle = "rgba(249, 115, 22, 0.85)";
            ctx.beginPath(); ctx.moveTo(sx - sw * 0.65, sy - sh * 0.5); ctx.lineTo(sx + sw * 0.65, sy - sh * 0.5);
            ctx.lineTo(sx + sw * 0.42, sy + sh * 0.5); ctx.lineTo(sx - sw * 0.42, sy + sh * 0.5); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(sx, sy + sh * 0.35, sw * 0.24, 0, Math.PI * 2); ctx.fill();
          }
          // Traditional 5-Point Star Lantern on Right
          const cx = W * 0.83, cy = H * 0.32, R = 42 * sc;
          ctx.translate(cx, cy);
          ctx.rotate(Math.sin(t * 1.1) * 0.09);
          radialBloom(ctx, 0, 0, R * 2.6, "rgba(250, 204, 21, 0.30)");
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 1.06, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(239, 68, 68, 0.88)";
          ctx.beginPath();
          for (let p = 0; p < 10; p++) {
            const r = p % 2 === 0 ? R : R * 0.42;
            const a = -Math.PI / 2 + (p * Math.PI) / 5;
            if (p === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          break;
        }

        case "halloweenDecor": {
          // Haunted Moon + Glowing Jack-o'-Lantern + Cute Floating Vector Ghosts + Flapping Bats
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 8; i++) {
              pool.push({ kind: i < 5 ? "bat" : "ghost", x: Math.random(), y: 0.14 + Math.random() * 0.52, vx: (i < 5 ? 0.0011 : 0.00045) + Math.random() * 0.0008, ph: Math.random() * Math.PI * 2, s: 0.75 + Math.random() * 0.5 });
            }
          }
          ctx.save();
          // Haunted Orange Moon top-left
          const mx = W * 0.18, my = H * 0.24, mr = 38 * sc;
          radialBloom(ctx, mx, my, mr * 3.5, "rgba(249, 115, 22, 0.26)");
          ctx.fillStyle = "#fdba74"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Bats & Cute Floating Ghosts
          for (const b of pool) {
            b.x += b.vx * (s.step || 1) * s.speed;
            if (b.x > 1.1) { b.x = -0.1; b.y = 0.14 + Math.random() * 0.52; }
            const bx = b.x * W, by = b.y * H + Math.sin(t * 2.6 + b.ph) * 14 * sc;
            if (b.kind === "bat") {
              const wing = Math.sin(t * 10 + b.ph) * 8 * sc * b.s, bs = 14 * sc * b.s;
              ctx.fillStyle = "#1e1b4b";
              ctx.beginPath(); ctx.moveTo(bx, by);
              ctx.quadraticCurveTo(bx - bs * 0.7, by - bs * 0.6 + wing, bx - bs * 1.4, by + wing * 0.4);
              ctx.quadraticCurveTo(bx - bs * 0.5, by + bs * 0.25, bx, by + bs * 0.2);
              ctx.quadraticCurveTo(bx + bs * 0.5, by + bs * 0.25, bx + bs * 1.4, by + wing * 0.4);
              ctx.quadraticCurveTo(bx + bs * 0.7, by - bs * 0.6 + wing, bx, by);
              ctx.closePath(); ctx.fill();
            } else {
              // Cute translucent ghost
              const gs = 16 * sc * b.s;
              ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
              ctx.beginPath();
              ctx.arc(bx, by - gs * 0.2, gs * 0.65, Math.PI, 0);
              ctx.lineTo(bx + gs * 0.65, by + gs * 0.65);
              ctx.lineTo(bx + gs * 0.25, by + gs * 0.42);
              ctx.lineTo(bx, by + gs * 0.68);
              ctx.lineTo(bx - gs * 0.25, by + gs * 0.42);
              ctx.lineTo(bx - gs * 0.65, by + gs * 0.65);
              ctx.closePath(); ctx.fill();
              ctx.fillStyle = "#0f172a";
              ctx.beginPath(); ctx.arc(bx - gs * 0.22, by - gs * 0.2, 2.2 * sc, 0, Math.PI * 2); ctx.arc(bx + gs * 0.22, by - gs * 0.2, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
            }
          }
          // Glowing Carved Jack-o'-Lantern bottom-right
          const px2 = W * 0.83, py2 = H * 0.80, pr = 36 * sc;
          const flick = 0.75 + 0.25 * Math.sin(t * 8.5);
          radialBloom(ctx, px2, py2, pr * 3.0 * flick, "rgba(249, 115, 22, 0.34)");
          ctx.fillStyle = "#166534"; ctx.fillRect(px2 - 4.5 * sc, py2 - pr * 1.15, 9 * sc, pr * 0.38);
          ctx.fillStyle = "#ea580c";
          ctx.beginPath(); ctx.ellipse(px2 - pr * 0.42, py2, pr * 0.62, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(px2 + pr * 0.42, py2, pr * 0.62, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath(); ctx.ellipse(px2, py2, pr * 0.68, pr * 0.88, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(254, 240, 138, ${flick.toFixed(2)})`;
          ctx.beginPath(); ctx.moveTo(px2 - pr * 0.38, py2 - pr * 0.14); ctx.lineTo(px2 - pr * 0.12, py2 - pr * 0.36); ctx.lineTo(px2 - pr * 0.05, py2 - pr * 0.10); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(px2 + pr * 0.38, py2 - pr * 0.14); ctx.lineTo(px2 + pr * 0.12, py2 - pr * 0.36); ctx.lineTo(px2 + pr * 0.05, py2 - pr * 0.10); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(px2 - pr * 0.44, py2 + pr * 0.18); ctx.quadraticCurveTo(px2, py2 + pr * 0.56, px2 + pr * 0.44, py2 + pr * 0.18);
          ctx.lineTo(px2 + pr * 0.22, py2 + pr * 0.28); ctx.lineTo(px2, py2 + pr * 0.18); ctx.lineTo(px2 - pr * 0.22, py2 + pr * 0.28); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }

        case "mapleLeaves": {
          // Real 5-Lobed Jagged Autumn Maple Leaves tumbling (NOT generic oval petals!)
          const sc = Math.max(0.4, Math.min(1.2, minDim / 680));
          const cnt = l.count ?? 28;
          if (!pool.length) {
            const cols = ["#dc2626", "#ea580c", "#f59e0b", "#b91c1c", "#d97706"];
            for (let i = 0; i < cnt; i++) {
              pool.push({
                x: Math.random(), y: Math.random(),
                vy: 0.0005 + Math.random() * 0.0009,
                vx: 0.00025 + Math.random() * 0.0004,
                rot: Math.random() * Math.PI * 2,
                vr: (Math.random() - 0.5) * 0.025,
                s: (0.7 + Math.random() * 0.7) * sc,
                ph: Math.random() * Math.PI * 2,
                col: cols[i % cols.length]
              });
            }
          }
          ctx.save();
          for (const lf of pool) {
            lf.y += lf.vy * (s.step || 1) * s.speed;
            lf.x += (lf.vx + Math.sin(t * 1.2 + lf.ph) * 0.0003) * (s.step || 1) * s.speed;
            lf.rot += lf.vr * (s.step || 1) * s.speed;
            if (lf.y > 1.08) { lf.y = -0.06; lf.x = Math.random(); }
            if (lf.x > 1.08) lf.x = -0.06;
            const lx = lf.x * W, ly = lf.y * H, r = 12 * lf.s;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(lf.rot);
            ctx.fillStyle = lf.col;
            ctx.globalAlpha = 0.86;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r * 0.22, -r * 0.45);
            ctx.lineTo(r * 0.82, -r * 0.52);
            ctx.lineTo(r * 0.45, -r * 0.05);
            ctx.lineTo(r * 0.72, r * 0.36);
            ctx.lineTo(r * 0.18, r * 0.32);
            ctx.lineTo(0, r * 0.85);
            ctx.lineTo(-r * 0.18, r * 0.32);
            ctx.lineTo(-r * 0.72, r * 0.36);
            ctx.lineTo(-r * 0.45, -r * 0.05);
            ctx.lineTo(-r * 0.82, -r * 0.52);
            ctx.lineTo(-r * 0.22, -r * 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "butterflies": {
          // Spring Cute Glowing Butterflies with flapping wings + 5-petal sakura
          const sc = Math.max(0.4, Math.min(1.2, minDim / 680));
          if (!pool.length) {
            for (let i = 0; i < 8; i++) {
              pool.push({ x: Math.random(), y: 0.18 + Math.random() * 0.65, vx: 0.0005 + Math.random() * 0.0006, ph: Math.random() * Math.PI * 2, s: 0.8 + Math.random() * 0.5 });
            }
          }
          ctx.save();
          for (const bf of pool) {
            bf.x += bf.vx * (s.step || 1) * s.speed;
            if (bf.x > 1.08) { bf.x = -0.08; bf.y = 0.18 + Math.random() * 0.65; }
            const bx = bf.x * W, by = bf.y * H + Math.sin(t * 2.4 + bf.ph) * 16 * sc;
            const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 7.5 + bf.ph));
            const r = 10 * sc * bf.s;
            ctx.save();
            ctx.translate(bx, by);
            ctx.fillStyle = "rgba(244, 114, 182, 0.85)";
            ctx.beginPath(); ctx.ellipse(-r * 0.55 * flap, -r * 0.3, r * 0.62 * flap, r * 0.48, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.55 * flap, -r * 0.3, r * 0.62 * flap, r * 0.48, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(251, 207, 232, 0.85)";
            ctx.beginPath(); ctx.ellipse(-r * 0.42 * flap, r * 0.32, r * 0.44 * flap, r * 0.35, 0.4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(r * 0.42 * flap, r * 0.32, r * 0.44 * flap, r * 0.35, -0.4, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "oceanWaves": {
          // Tropical Summer Animated Ocean Waves along bottom + Palm Tree Silhouette on Right
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          for (let wv = 0; wv < 3; wv++) {
            ctx.fillStyle = wv === 0 ? "rgba(14, 116, 144, 0.34)" : wv === 1 ? "rgba(6, 182, 212, 0.24)" : "rgba(56, 189, 248, 0.18)";
            ctx.beginPath();
            const baseY = H * (0.82 + wv * 0.055);
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += Math.max(20, W / 24)) {
              const y = baseY + Math.sin(x * 0.014 + t * (1.2 + wv * 0.45) + wv * 1.8) * (10 * sc);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
          // Palm Tree Silhouette bottom-right
          const px2 = W * 0.89, py2 = H * 0.96;
          ctx.strokeStyle = "rgba(15, 23, 42, 0.72)"; ctx.lineWidth = 7 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(px2, py2); ctx.quadraticCurveTo(px2 - 14 * sc, py2 - 68 * sc, px2 - 28 * sc, py2 - 126 * sc); ctx.stroke();
          const tx = px2 - 28 * sc, ty = py2 - 126 * sc;
          ctx.lineWidth = 3.5 * sc;
          [-2.4, -1.7, -0.9, -0.2, 0.45].forEach((ang) => {
            const fx = tx + Math.cos(ang) * 44 * sc, fy = ty + Math.sin(ang) * 34 * sc + 10 * sc;
            ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + fx) * 0.5, ty - 14 * sc, fx, fy); ctx.stroke();
          });
          ctx.restore();
          break;
        }

        case "bobaDecor": {
          // Warm Creamy Milk-Tea Theme: Full Bed of Glossy Black Tapioca Pearls along Bottom + Cute Kawaii Cup + Cute Floating Icons (hearts, sparkles, smiling boba)
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          if (!pool.length) {
            // Bottom pile of glossy black tapioca pearls across full width
            const pCount = 26;
            for (let i = 0; i < pCount; i++) {
              pool.push({
                kind: "pearl",
                x: (i + 0.35 + (Math.random() - 0.5) * 0.4) / pCount,
                row: i % 2,
                r: 12 + Math.random() * 6,
                ph: Math.random() * Math.PI * 2
              });
            }
            // Cute floating mini icons (hearts, sparkles, smiling pearls)
            for (let i = 0; i < 12; i++) {
              pool.push({
                kind: i % 3 === 0 ? "heart" : i % 3 === 1 ? "sparkle" : "miniBoba",
                x: 0.08 + Math.random() * 0.84,
                y: 0.14 + Math.random() * 0.62,
                vy: 0.00028 + Math.random() * 0.00035,
                ph: Math.random() * Math.PI * 2,
                s: 0.8 + Math.random() * 0.5
              });
            }
          }
          ctx.save();
          // Soft creamy milk-tea wave band along bottom
          const cg = ctx.createLinearGradient(0, H * 0.72, 0, H);
          cg.addColorStop(0, "rgba(232, 205, 168, 0)");
          cg.addColorStop(0.55, "rgba(214, 177, 132, 0.28)");
          cg.addColorStop(1, "rgba(180, 134, 88, 0.48)");
          ctx.fillStyle = cg;
          ctx.fillRect(0, H * 0.72, W, H * 0.28);

          // Glossy Black Tapioca Pearls piled & gently bobbing along the entire bottom!
          for (const p of pool) {
            if (p.kind !== "pearl") continue;
            const bx = p.x * W;
            const by = H - (p.row === 0 ? 14 : 30) * sc + Math.sin(t * 1.6 + p.ph) * 2.5 * sc;
            const br = p.r * sc;
            const pg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, 1, bx, by, br);
            pg.addColorStop(0, "#4a2e1f");
            pg.addColorStop(0.45, "#1f120b");
            pg.addColorStop(1, "#0d0704");
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
            // Cute glossy highlight dot
            ctx.fillStyle = "rgba(255, 245, 230, 0.52)";
            ctx.beginPath(); ctx.ellipse(bx - br * 0.32, by - br * 0.32, br * 0.24, br * 0.14, -0.6, 0, Math.PI * 2); ctx.fill();
          }

          // Cute Floating Icons (hearts, sparkles, smiling pearls)
          for (const it of pool) {
            if (it.kind === "pearl") continue;
            it.y -= it.vy * (s.step || 1) * s.speed;
            if (it.y < 0.06) { it.y = 0.78; it.x = 0.08 + Math.random() * 0.84; }
            const ix = it.x * W + Math.sin(t * 1.4 + it.ph) * 8 * sc;
            const iy = it.y * H;
            const s = 9 * sc * it.s;
            if (it.kind === "heart") {
              ctx.fillStyle = "rgba(251, 182, 206, 0.78)";
              ctx.beginPath();
              ctx.moveTo(ix, iy + s * 0.45);
              ctx.bezierCurveTo(ix - s, iy - s * 0.2, ix - s * 0.5, iy - s * 0.9, ix, iy - s * 0.3);
              ctx.bezierCurveTo(ix + s * 0.5, iy - s * 0.9, ix + s, iy - s * 0.2, ix, iy + s * 0.45);
              ctx.fill();
            } else if (it.kind === "sparkle") {
              ctx.fillStyle = "rgba(254, 243, 199, 0.85)";
              ctx.beginPath();
              ctx.moveTo(ix, iy - s * 0.8); ctx.quadraticCurveTo(ix, iy, ix + s * 0.8, iy);
              ctx.quadraticCurveTo(ix, iy, ix, iy + s * 0.8); ctx.quadraticCurveTo(ix, iy, ix - s * 0.8, iy);
              ctx.quadraticCurveTo(ix, iy, ix, iy - s * 0.8); ctx.fill();
            } else {
              // Cute smiling floating boba pearl (^ᴗ^)
              ctx.fillStyle = "#291810";
              ctx.beginPath(); ctx.arc(ix, iy, s * 0.85, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = "#fde68a";
              ctx.beginPath(); ctx.arc(ix - s * 0.28, iy - s * 0.1, 1.4 * sc, 0, Math.PI * 2); ctx.arc(ix + s * 0.28, iy - s * 0.1, 1.4 * sc, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 1.2 * sc;
              ctx.beginPath(); ctx.arc(ix, iy + s * 0.05, s * 0.22, 0.15, Math.PI - 0.15); ctx.stroke();
            }
          }

          // Cute Kawaii Milk-Tea Cup on Right
          const cx = W * 0.84, cy = H * 0.66 + Math.sin(t * 1.5) * 5 * sc;
          const cw = 52 * sc, ch = 72 * sc;
          ctx.translate(cx, cy);
          // Fat pastel striped straw
          ctx.save(); ctx.rotate(0.18);
          ctx.fillStyle = "#f472b6"; ctx.fillRect(-5 * sc, -ch * 0.96, 10 * sc, ch * 0.56);
          ctx.fillStyle = "#fdf2f8"; ctx.fillRect(-5 * sc, -ch * 0.82, 10 * sc, 5 * sc); ctx.fillRect(-5 * sc, -ch * 0.64, 10 * sc, 5 * sc);
          ctx.restore();
          // Dome lid
          ctx.fillStyle = "rgba(255, 251, 245, 0.28)"; ctx.strokeStyle = "rgba(255, 247, 237, 0.85)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(0, -ch * 0.42, cw * 0.55, Math.PI, 0); ctx.fill(); ctx.stroke();
          // Cup body (creamy milk-tea gradient)
          const cupG = ctx.createLinearGradient(0, -ch * 0.42, 0, ch * 0.48);
          cupG.addColorStop(0, "#f5deb3"); cupG.addColorStop(0.55, "#ddb483"); cupG.addColorStop(1, "#a67546");
          ctx.fillStyle = cupG;
          ctx.beginPath();
          ctx.moveTo(-cw * 0.55, -ch * 0.42); ctx.lineTo(cw * 0.55, -ch * 0.42);
          ctx.lineTo(cw * 0.39, ch * 0.48); ctx.lineTo(-cw * 0.39, ch * 0.48);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Cute kawaii face on the cup!
          ctx.fillStyle = "#291810";
          ctx.beginPath(); ctx.arc(-cw * 0.16, -ch * 0.04, 3 * sc, 0, Math.PI * 2); ctx.arc(cw * 0.16, -ch * 0.04, 3 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(244, 114, 182, 0.65)";
          ctx.beginPath(); ctx.ellipse(-cw * 0.26, ch * 0.03, 4.5 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.ellipse(cw * 0.26, ch * 0.03, 4.5 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#291810"; ctx.lineWidth = 2 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.arc(0, ch * 0.01, 5 * sc, 0.15, Math.PI - 0.15); ctx.stroke();
          // Pearls inside bottom of cup
          [[-11, 24], [0, 27], [11, 23], [-5, 17], [7, 17]].forEach(([bx, by]) => {
            ctx.fillStyle = "#1c1008"; ctx.beginPath(); ctx.arc(bx * sc, by * sc, 4.8 * sc, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          break;
        }

        case "rubik3d": {
          // Kiểu A: Large 3D Isometric Rubik's Cube with Animated Layer-by-Layer 90-Degree Slice Turns (Zero Mouse Parallax!)
          const sc = Math.max(0.48, Math.min(1.25, minDim / 640));
          const cx = W * 0.74, cy = H * 0.52 + Math.sin(t * 1.1) * 8 * sc;
          const sz = 28 * sc;
          const ux = sz * 0.866, uy = sz * 0.5;
          // Cycle animated color permutation every 2.2s to simulate real speedcubing layer turns
          const phase = Math.floor(t / 2.2) % 4;
          const turnFrac = (t % 2.2) < 0.45 ? Math.sin(((t % 2.2) / 0.45) * Math.PI) : 0;
          const topSets = [
            ["#facc15","#f8fafc","#facc15","#ef4444","#facc15","#22c55e","#f8fafc","#f97316","#facc15"],
            ["#22c55e","#facc15","#f8fafc","#facc15","#facc15","#ef4444","#f97316","#f8fafc","#22c55e"],
            ["#ef4444","#22c55e","#facc15","#f8fafc","#facc15","#f97316","#22c55e","#facc15","#ef4444"],
            ["#f97316","#ef4444","#22c55e","#facc15","#facc15","#f8fafc","#ef4444","#22c55e","#f97316"]
          ];
          const leftSets = [
            ["#ef4444","#2563eb","#ef4444","#f97316","#ef4444","#facc15","#22c55e","#ef4444","#2563eb"],
            ["#2563eb","#f97316","#22c55e","#ef4444","#ef4444","#2563eb","#facc15","#22c55e","#f97316"],
            ["#f97316","#22c55e","#facc15","#2563eb","#ef4444","#f97316","#ef4444","#2563eb","#22c55e"],
            ["#22c55e","#facc15","#ef4444","#f97316","#ef4444","#22c55e","#2563eb","#f97316","#facc15"]
          ];
          const rightSets = [
            ["#2563eb","#22c55e","#f97316","#2563eb","#2563eb","#f8fafc","#facc15","#2563eb","#22c55e"],
            ["#22c55e","#f8fafc","#facc15","#f97316","#2563eb","#22c55e","#2563eb","#f97316","#f8fafc"],
            ["#f8fafc","#facc15","#2563eb","#22c55e","#2563eb","#f8fafc","#f97316","#22c55e","#facc15"],
            ["#facc15","#2563eb","#22c55e","#f8fafc","#2563eb","#f97316","#22c55e","#f8fafc","#2563eb"]
          ];
          const topC = topSets[phase], leftC = leftSets[phase], rightC = rightSets[phase];
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, -10 * sc, sz * 5.8, "rgba(56, 189, 248, 0.20)");
          const drawTile = (pts, col, liftY = 0) => {
            ctx.fillStyle = col; ctx.strokeStyle = "#05070e"; ctx.lineWidth = Math.max(2.2, 3.2 * sc);
            ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1] + liftY);
            for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1] + liftY);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          };
          const topLift = -turnFrac * 10 * sc; // Top layer lifts & snaps smoothly during turn!
          let idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = (c - r) * ux, oy = (c + r) * uy - 3 * sz;
            drawTile([[ox, oy], [ox + ux, oy + uy], [ox, oy + 2 * uy], [ox - ux, oy + uy]], topC[idx++], topLift);
          }
          idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = (c - 3) * ux, oy = (c + 3) * uy + (r - 3) * sz;
            drawTile([[ox, oy], [ox + ux, oy + uy], [ox + ux, oy + uy + sz], [ox, oy + sz]], leftC[idx++], r === 0 ? topLift : 0);
          }
          idx = 0;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
            const ox = c * ux, oy = (6 - c) * uy + (r - 3) * sz;
            drawTile([[ox, oy], [ox + ux, oy - uy], [ox + ux, oy - uy + sz], [ox, oy + sz]], rightC[idx++], r === 0 ? topLift : 0);
          }
          ctx.restore();
          break;
        }

        case "gamingDecor": {
          // Bold Neon 2D Gamepad Controller Icon + Live Animated RGB Underglow Wave along Bottom
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // Live animated RGB neon strip along bottom edge
          const hue = (t * 65) % 360;
          const rgbG = ctx.createLinearGradient(0, H, W, H);
          rgbG.addColorStop(0, `hsla(${hue}, 95%, 60%, 0.72)`);
          rgbG.addColorStop(0.5, `hsla(${(hue + 120) % 360}, 95%, 60%, 0.72)`);
          rgbG.addColorStop(1, `hsla(${(hue + 240) % 360}, 95%, 60%, 0.72)`);
          ctx.fillStyle = rgbG;
          ctx.fillRect(0, H - 5 * sc, W, 5 * sc);
          const glowG = ctx.createLinearGradient(0, H - 48 * sc, 0, H);
          glowG.addColorStop(0, "rgba(168, 85, 247, 0)");
          glowG.addColorStop(1, `hsla(${hue}, 90%, 55%, 0.22)`);
          ctx.fillStyle = glowG;
          ctx.fillRect(0, H - 48 * sc, W, 48 * sc);

          // Bold Glowing 2D Gamepad Controller on Right
          const cx = W * 0.80, cy = H * 0.48 + Math.sin(t * 1.6) * 6 * sc;
          ctx.translate(cx, cy);
          ctx.rotate(-0.08 + Math.sin(t * 0.9) * 0.04);
          const R = 52 * sc;
          radialBloom(ctx, 0, 0, R * 2.4, `hsla(${(hue + 60) % 360}, 90%, 60%, 0.22)`);
          ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
          ctx.strokeStyle = `hsla(${hue}, 95%, 68%, 0.95)`;
          ctx.lineWidth = 2.8 * sc;
          // Controller body silhouette
          ctx.beginPath();
          ctx.moveTo(-R * 0.65, -R * 0.36);
          ctx.lineTo(R * 0.65, -R * 0.36);
          ctx.quadraticCurveTo(R * 1.05, -R * 0.34, R * 1.12, R * 0.35);
          ctx.quadraticCurveTo(R * 1.05, R * 0.72, R * 0.68, R * 0.56);
          ctx.lineTo(R * 0.36, R * 0.24);
          ctx.lineTo(-R * 0.36, R * 0.24);
          ctx.lineTo(-R * 0.68, R * 0.56);
          ctx.quadraticCurveTo(-R * 1.05, R * 0.72, -R * 1.12, R * 0.35);
          ctx.quadraticCurveTo(-R * 1.05, -R * 0.34, -R * 0.65, -R * 0.36);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          // D-Pad left
          ctx.fillStyle = "#38bdf8";
          ctx.fillRect(-R * 0.68, -R * 0.08, R * 0.32, R * 0.11);
          ctx.fillRect(-R * 0.575, -R * 0.185, R * 0.11, R * 0.32);
          // ABXY Colored Buttons right
          [[0.52, -0.14, "#22c55e"], [0.66, -0.02, "#ef4444"], [0.52, 0.10, "#3b82f6"], [0.38, -0.02, "#facc15"]].forEach(([bx, by, col]) => {
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.arc(R * bx, R * by, 5.2 * sc, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
          break;
        }

        case "esportsDecor": {
          // Esports Championship Trophy + Crossed Cyber Blades Emblem
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          const cx = W * 0.80, cy = H * 0.46;
          const R = 50 * sc;
          ctx.save();
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 2.5, "rgba(239, 68, 68, 0.26)");
          // Crossed neon cyber blades behind
          ctx.strokeStyle = "#f43f5e"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-R * 0.92, -R * 0.82); ctx.lineTo(R * 0.92, R * 0.82); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(R * 0.92, -R * 0.82); ctx.lineTo(-R * 0.92, R * 0.82); ctx.stroke();
          // Championship Trophy Cup
          ctx.fillStyle = "rgba(250, 204, 21, 0.92)"; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          ctx.moveTo(-R * 0.46, -R * 0.54); ctx.lineTo(R * 0.46, -R * 0.54);
          ctx.quadraticCurveTo(R * 0.42, R * 0.14, 0, R * 0.22);
          ctx.quadraticCurveTo(-R * 0.42, R * 0.14, -R * 0.46, -R * 0.54);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillRect(-R * 0.10, R * 0.22, R * 0.20, R * 0.34);
          ctx.fillRect(-R * 0.34, R * 0.56, R * 0.68, R * 0.14);
          ctx.restore();
          break;
        }

        case "musicEqualizer": {
          // Live 24-Bar Audio Equalizer across Bottom + Neon Vinyl / Headphones + Floating Notes
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // 24 animated equalizer bars
          const bars = 24;
          const bw = (W * 0.84) / bars;
          const startX = W * 0.08;
          for (let i = 0; i < bars; i++) {
            const val = 0.22 + 0.78 * Math.abs(Math.sin(t * 2.8 + i * 0.55) * Math.cos(t * 1.4 - i * 0.32));
            const bh = val * H * 0.22;
            const bg2 = ctx.createLinearGradient(0, H - bh, 0, H);
            bg2.addColorStop(0, "#c084fc"); bg2.addColorStop(0.5, "#38bdf8"); bg2.addColorStop(1, "rgba(56, 189, 248, 0.15)");
            ctx.fillStyle = bg2;
            ctx.fillRect(startX + i * bw + bw * 0.18, H - bh, bw * 0.64, bh);
          }
          // Spinning Neon Vinyl Record top-right
          const vx = W * 0.82, vy = H * 0.36, vr = 42 * sc;
          ctx.translate(vx, vy);
          ctx.rotate(t * 1.2);
          radialBloom(ctx, 0, 0, vr * 2.2, "rgba(192, 132, 252, 0.24)");
          ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.arc(0, 0, vr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, vr * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, vr * 0.52, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(0, 0, vr * 0.30, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#090d16"; ctx.beginPath(); ctx.arc(0, 0, vr * 0.08, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }

        case "stemAtom": {
          // Bohr Atom with Orbiting Electrons + Floating Math/Physics Formulas + DNA Helix
          const sc = Math.max(0.38, Math.min(1.2, minDim / 680));
          ctx.save();
          // Floating STEM symbols
          ctx.font = `700 ${Math.round(16 * sc)}px Georgia, serif`;
          ctx.fillStyle = "rgba(52, 211, 153, 0.38)";
          [["E = mc²", 0.10, 0.22], ["∑ f(x)", 0.16, 0.76], ["π ≈ 3.1415", 0.44, 0.18], ["ΔE · Δt ≥ ħ/2", 0.36, 0.84], ["∞", 0.24, 0.46]].forEach(([s, sx, sy], idx) => {
            ctx.fillText(s, W * sx, H * sy + Math.sin(t * 1.1 + idx) * 7 * sc);
          });
          // Animated Bohr Atom on Right
          const cx = W * 0.80, cy = H * 0.48, R = 54 * sc;
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 2.4, "rgba(16, 185, 129, 0.22)");
          ctx.fillStyle = "#34d399";
          ctx.beginPath(); ctx.arc(0, 0, 8.5 * sc, 0, Math.PI * 2); ctx.fill();
          for (let k = 0; k < 3; k++) {
            ctx.save();
            ctx.rotate((k * Math.PI) / 3 + t * 0.15);
            ctx.strokeStyle = "rgba(52, 211, 153, 0.65)"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.38, 0, 0, Math.PI * 2); ctx.stroke();
            const ea = t * (2.2 + k * 0.4) + k * 2;
            const ex = Math.cos(ea) * R, ey = Math.sin(ea) * R * 0.38;
            ctx.fillStyle = "#a7f3d0"; ctx.beginPath(); ctx.arc(ex, ey, 4.2 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }

        case "blackHole": {
          // True 60fps Animated Gargantua Black Hole: Spinning Relativistic Accretion Disk, Spiralling Matter & Lensing Halo
          const sc = Math.max(0.45, Math.min(1.35, minDim / 640));
          const cx = W * (l.x ?? 0.64);
          const cy = H * (l.y ?? 0.48);
          const R = 56 * sc;
          const pulse = 1 + Math.sin(t * 1.8) * 0.035;
          ctx.save();
          ctx.translate(cx, cy);

          // 1. Expanding subtle gravitational wave ripples
          for (let w = 0; w < 3; w++) {
            const prog = (t * 0.22 + w / 3) % 1;
            const wr = R * (1.25 + prog * 4.2);
            ctx.strokeStyle = `rgba(251, 146, 60, ${((1 - prog) * 0.14).toFixed(3)})`;
            ctx.lineWidth = 1.4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, wr, 0, Math.PI * 2); ctx.stroke();
          }

          // 2. Deep ambient relativistic glow
          radialBloom(ctx, 0, 0, R * 4.8 * pulse, "rgba(251, 146, 60, 0.22)");
          radialBloom(ctx, 0, 0, R * 2.5 * pulse, "rgba(254, 215, 170, 0.20)");

          // 3. Back half of warped gravitational lensing halo (upper & lower bent disk light)
          ctx.save();
          ctx.rotate(-0.22);
          for (let ring = 0; ring < 4; ring++) {
            const rr = R * (1.08 + ring * 0.11);
            const alpha = (0.72 - ring * 0.15) * (0.88 + 0.12 * Math.sin(t * 2.6 + ring));
            ctx.strokeStyle = ring === 0 ? `rgba(255, 247, 220, ${alpha.toFixed(3)})` : `rgba(251, 146, 60, ${alpha.toFixed(3)})`;
            ctx.lineWidth = (4.2 - ring * 0.8) * sc;
            ctx.beginPath(); ctx.arc(0, 0, rr, Math.PI * 1.03, Math.PI * 1.97); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, rr * 1.02, Math.PI * 0.06, Math.PI * 0.94); ctx.stroke();
          }

          // 4. Spinning tilted accretion disk (back-to-front animated plasma arcs)
          ctx.save();
          ctx.scale(1, 0.27);
          const dg = ctx.createRadialGradient(0, 0, R * 1.06, 0, 0, R * 3.8);
          dg.addColorStop(0, "rgba(255, 250, 225, 0.96)");
          dg.addColorStop(0.24, "rgba(251, 165, 65, 0.85)");
          dg.addColorStop(0.58, "rgba(194, 65, 12, 0.42)");
          dg.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(0, 0, R * 3.8, 0, Math.PI * 2); ctx.fill();

          // Animated rotating hot plasma streams & Doppler streaks
          for (let s = 0; s < 14; s++) {
            const orbitR = R * (1.22 + (s / 14) * 2.35);
            const angSpd = (1.9 - (s / 14) * 1.15) * (s % 2 === 0 ? 1 : 0.82);
            const a0 = t * angSpd + s * 1.37;
            const span = 0.55 + (s % 3) * 0.35;
            const bright = s < 5 ? "255, 244, 210" : "251, 146, 60";
            ctx.strokeStyle = `rgba(${bright}, ${(0.72 - (s / 14) * 0.45).toFixed(3)})`;
            ctx.lineWidth = (3.4 - (s / 14) * 2.0) * sc;
            ctx.beginPath();
            ctx.arc(0, 0, orbitR, a0, a0 + span);
            ctx.stroke();
          }

          // Spiralling infalling matter particles pulled into the event horizon
          for (let p = 0; p < 28; p++) {
            const life = (t * 0.38 + p / 28) % 1;
            const pr = R * (3.7 - life * 2.62);
            const pa = p * 2.399 + life * 5.8 + t * 0.9;
            const pxp = Math.cos(pa) * pr;
            const pyp = Math.sin(pa) * pr;
            const a = Math.sin(life * Math.PI) * 0.88;
            ctx.fillStyle = life > 0.65 ? `rgba(255, 251, 235, ${a.toFixed(3)})` : `rgba(251, 146, 60, ${a.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(pxp, pyp, (1.6 + (1 - life) * 1.8) * sc, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // 5. Pure pitch-black Event Horizon + razor-sharp shimmering photon ring
          ctx.fillStyle = "#000000";
          ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 248, 220, ${(0.88 + 0.12 * Math.sin(t * 4.2)).toFixed(3)})`;
          ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 1.02, 0, Math.PI * 2); ctx.stroke();

          // 6. Front crossing equatorial plasma band in front of the black hole shadow
          ctx.save();
          ctx.scale(1, 0.27);
          for (let f = 0; f < 5; f++) {
            const fr = R * (1.28 + f * 0.34);
            const fa = (t * (1.7 - f * 0.22) + f * 1.1) % (Math.PI * 2);
            ctx.strokeStyle = f < 2 ? "rgba(255, 250, 225, 0.92)" : "rgba(251, 146, 60, 0.72)";
            ctx.lineWidth = (4.0 - f * 0.55) * sc;
            ctx.beginPath();
            ctx.arc(0, 0, fr, 0.08 + Math.sin(fa) * 0.08, Math.PI - 0.08 + Math.cos(fa) * 0.08);
            ctx.stroke();
          }
          ctx.restore();

          ctx.restore();
          ctx.restore();
          break;
        }
        case "bobaPearls": {
          // Cute 2D Animated Glossy Tapioca Pearls Floating & Bobbing Along the Bottom
          const count = l.count ?? 24;
          const sc = Math.max(0.55, Math.min(1.25, minDim / 720));
          ctx.save();
          for (let i = 0; i < count; i++) {
            const seed = (i * 1.6180339) % 1;
            const r = (10 + (i % 5) * 3.2) * sc;
            const bx = ((seed * 1.12 - 0.06) * W + Math.sin(t * (0.55 + (i % 4) * 0.14) + i * 1.7) * 18 * sc + W) % (W + 40) - 20;
            const baseDepth = H - r * 1.2 - ((i * 29) % Math.max(40, Math.round(H * 0.18)));
            const by = baseDepth + Math.sin(t * (1.1 + (i % 3) * 0.35) + i * 2.1) * (10 + (i % 4) * 4) * sc;
            // Soft shadow
            ctx.fillStyle = "rgba(74, 39, 16, 0.24)";
            ctx.beginPath(); ctx.arc(bx + 2 * sc, by + 3 * sc, r, 0, Math.PI * 2); ctx.fill();
            // Rich glossy dark brown pearl body
            const pg = ctx.createRadialGradient(bx - r * 0.32, by - r * 0.32, r * 0.08, bx, by, r);
            pg.addColorStop(0, "#6b3e26");
            pg.addColorStop(0.45, "#2d160c");
            pg.addColorStop(1, "#160904");
            ctx.fillStyle = pg;
            ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill();
            // Cute 2D crisp specular highlight dot
            ctx.fillStyle = "rgba(255, 245, 230, 0.72)";
            ctx.beginPath(); ctx.arc(bx - r * 0.34, by - r * 0.34, r * 0.22, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "rgba(255, 245, 230, 0.40)";
            ctx.beginPath(); ctx.arc(bx - r * 0.14, by - r * 0.52, r * 0.10, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "coffeeSteam": {
          // Soft Animated Hot Coffee Steam Wisps Rising Gently
          const sx = W * (l.x ?? 0.755), sy = H * (l.y ?? 0.69);
          const sc = Math.max(0.5, Math.min(1.25, minDim / 720));
          ctx.save();
          for (let i = 0; i < 6; i++) {
            const life = (t * 0.26 + i / 6) % 1;
            const y = sy - life * 125 * sc;
            const x = sx + Math.sin(life * 5.2 + i * 1.4 + t * 1.1) * (14 + life * 16) * sc + (i - 2.5) * 6 * sc;
            const rad = (10 + life * 24) * sc;
            const alpha = Math.sin(life * Math.PI) * 0.24;
            const sg = ctx.createRadialGradient(x, y, 1, x, y, rad);
            sg.addColorStop(0, `rgba(255, 248, 235, ${alpha.toFixed(3)})`);
            sg.addColorStop(1, "rgba(255, 248, 235, 0)");
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneIronMan": {
          // Full Vector Portrait: Iron Man MK-85 Helmet, Shoulders, Glowing Eyes, Arc Reactor & Dual Repulsor Blasts
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.35, cy = H * 0.54 + py * 0.35;
          const pulse = 0.90 + 0.10 * Math.sin(t * 3.8);
          ctx.save();
          // Subtle Stark diagonal HUD lines
          ctx.strokeStyle = "rgba(239, 68, 68, 0.10)"; ctx.lineWidth = 1.2;
          for (let i = 0; i < 5; i++) {
            const ox = (i * 130 + (t * 20) % 130) - 60;
            ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox - H * 0.35, H); ctx.stroke();
          }
          ctx.translate(cx, cy + Math.sin(t * 1.4) * 5 * sc);
          radialBloom(ctx, 0, -10 * sc, 210 * sc * pulse, "rgba(56, 189, 248, 0.20)");
          // Armored Crimson Shoulders & Torso Silhouette
          ctx.fillStyle = "#5c0b16"; ctx.strokeStyle = "rgba(250, 204, 21, 0.55)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-115 * sc, 155 * sc); ctx.lineTo(-92 * sc, 36 * sc); ctx.lineTo(-44 * sc, 14 * sc);
          ctx.lineTo(44 * sc, 14 * sc); ctx.lineTo(92 * sc, 36 * sc); ctx.lineTo(115 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold shoulder trim accents
          ctx.fillStyle = "rgba(234, 179, 8, 0.72)";
          ctx.beginPath(); ctx.moveTo(-88 * sc, 42 * sc); ctx.lineTo(-46 * sc, 24 * sc); ctx.lineTo(-56 * sc, 62 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(88 * sc, 42 * sc); ctx.lineTo(46 * sc, 24 * sc); ctx.lineTo(56 * sc, 62 * sc); ctx.closePath(); ctx.fill();
          // MK-85 Helmet Dome (Crimson)
          ctx.fillStyle = "#881322"; ctx.strokeStyle = "rgba(254, 240, 138, 0.72)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-42 * sc, -48 * sc); ctx.quadraticCurveTo(-46 * sc, -118 * sc, 0, -124 * sc);
          ctx.quadraticCurveTo(46 * sc, -118 * sc, 42 * sc, -48 * sc);
          ctx.lineTo(34 * sc, 8 * sc); ctx.lineTo(0, 22 * sc); ctx.lineTo(-34 * sc, 8 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold Faceplate
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath();
          ctx.moveTo(-30 * sc, -82 * sc); ctx.lineTo(-14 * sc, -96 * sc); ctx.lineTo(-8 * sc, -78 * sc);
          ctx.lineTo(8 * sc, -78 * sc); ctx.lineTo(14 * sc, -96 * sc); ctx.lineTo(30 * sc, -82 * sc);
          ctx.lineTo(26 * sc, -22 * sc); ctx.lineTo(16 * sc, 4 * sc); ctx.lineTo(-16 * sc, 4 * sc); ctx.lineTo(-26 * sc, -22 * sc);
          ctx.closePath(); ctx.fill();
          // Glowing Cyan Slit Eyes
          radialBloom(ctx, -14 * sc, -52 * sc, 18 * sc, "rgba(125, 211, 252, 0.65)");
          radialBloom(ctx, 14 * sc, -52 * sc, 18 * sc, "rgba(125, 211, 252, 0.65)");
          ctx.fillStyle = "#e0f2fe";
          ctx.beginPath(); ctx.moveTo(-24 * sc, -56 * sc); ctx.lineTo(-6 * sc, -50 * sc); ctx.lineTo(-20 * sc, -47 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(24 * sc, -56 * sc); ctx.lineTo(6 * sc, -50 * sc); ctx.lineTo(20 * sc, -47 * sc); ctx.closePath(); ctx.fill();
          // Jaw slit
          ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-14 * sc, -12 * sc); ctx.lineTo(14 * sc, -12 * sc); ctx.stroke();
          // Glowing MK-85 Triangular Chest Arc Reactor
          radialBloom(ctx, 0, 74 * sc, 46 * sc * pulse, "rgba(56, 189, 248, 0.55)");
          ctx.fillStyle = "#e0f2fe"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.moveTo(-22 * sc, 58 * sc); ctx.lineTo(22 * sc, 58 * sc); ctx.lineTo(0, 96 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Left Outstretched Repulsor Blast Orb
          const rx = -132 * sc, ry = 54 * sc;
          radialBloom(ctx, rx, ry, 58 * sc * pulse, "rgba(56, 189, 248, 0.55)");
          ctx.fillStyle = "#f0f9ff"; ctx.beginPath(); ctx.arc(rx, ry, 14 * sc * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(125, 211, 252, 0.80)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(rx, ry, 24 * sc * pulse, t * 2, t * 2 + Math.PI * 1.4); ctx.stroke();
          ctx.restore();
          break;
        }
        case "sceneThor": {
          // Full Vector Scene: Thor Armored Silhouette + Flowing Red Cape + Glowing Mjolnir + Bifrost Beams & Lightning
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          ctx.save();
          const prismCols = ["rgba(56,189,248,0.13)", "rgba(99,102,241,0.11)", "rgba(192,132,252,0.10)", "rgba(244,114,182,0.08)"];
          for (let i = 0; i < 8; i++) {
            const bx = ((i * 0.15 + t * 0.025) % 1.3 - 0.15) * W;
            const bw = (22 + (i % 3) * 16) * sc;
            ctx.fillStyle = prismCols[i % prismCols.length];
            ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + bw, 0); ctx.lineTo(bx - H * 0.34 + bw, H); ctx.lineTo(bx - H * 0.34, H); ctx.closePath(); ctx.fill();
          }
          const cx = W * 0.78 + px * 0.3, cy = H * 0.56 + py * 0.3;
          ctx.translate(cx, cy);
          // Flowing Crimson Cape billowing behind
          ctx.fillStyle = "rgba(153, 27, 27, 0.82)";
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -48 * sc);
          ctx.quadraticCurveTo(-110 * sc + Math.sin(t * 2.2) * 14 * sc, 45 * sc, -135 * sc + Math.cos(t * 1.8) * 12 * sc, 155 * sc);
          ctx.lineTo(42 * sc, 155 * sc); ctx.lineTo(36 * sc, -48 * sc); ctx.closePath(); ctx.fill();
          // Armored Asgardian Torso & Head Silhouette
          ctx.fillStyle = "#0f172a"; ctx.strokeStyle = "rgba(148, 163, 184, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-48 * sc, 155 * sc); ctx.lineTo(-56 * sc, -28 * sc); ctx.lineTo(-22 * sc, -52 * sc);
          ctx.lineTo(22 * sc, -52 * sc); ctx.lineTo(54 * sc, -24 * sc); ctx.lineTo(46 * sc, 155 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Chest armor discs (6 glowing silver-blue Asgardian plates)
          ctx.fillStyle = "rgba(186, 230, 253, 0.65)";
          for (let r = 0; r < 3; r++) for (let c = -1; c <= 1; c += 2) {
            ctx.beginPath(); ctx.arc(c * 20 * sc, (-18 + r * 26) * sc, 6.5 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // Head + glowing lightning eyes
          ctx.fillStyle = "#0f172a"; ctx.beginPath(); ctx.arc(0, -78 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          radialBloom(ctx, -8 * sc, -80 * sc, 12 * sc, "rgba(125, 211, 252, 0.85)");
          radialBloom(ctx, 8 * sc, -80 * sc, 12 * sc, "rgba(125, 211, 252, 0.85)");
          ctx.fillStyle = "#e0f2fe"; ctx.fillRect(-13 * sc, -82 * sc, 8 * sc, 3.5 * sc); ctx.fillRect(5 * sc, -82 * sc, 8 * sc, 3.5 * sc);
          // Raised Right Arm Gripping Mjolnir Hammer!
          const hx = -98 * sc, hy = -72 * sc + Math.sin(t * 2) * 4 * sc;
          ctx.strokeStyle = "#334155"; ctx.lineWidth = 14 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(-46 * sc, -22 * sc); ctx.lineTo(hx + 22 * sc, hy + 28 * sc); ctx.stroke();
          ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.48);
          radialBloom(ctx, 0, 0, 72 * sc, "rgba(56, 189, 248, 0.42)");
          ctx.fillStyle = "#78350f"; ctx.fillRect(-5 * sc, 18 * sc, 10 * sc, 54 * sc); // leather handle
          ctx.fillStyle = "#64748b"; ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-34 * sc, -22 * sc, 68 * sc, 44 * sc, 6 * sc) : ctx.rect(-34 * sc, -22 * sc, 68 * sc, 44 * sc);
          ctx.fill(); ctx.stroke();
          ctx.restore();
          // Crackling lightning arcs from Mjolnir
          for (let b = 0; b < 4; b++) {
            const ang = t * 1.4 + b * 1.57;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(224, 242, 254, 0.88)" : "rgba(56, 189, 248, 0.72)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(hx, hy);
            for (let s = 1; s <= 5; s++) {
              const dist = s * 22 * sc, jit = Math.sin(t * 18 + b * 5 + s * 3) * 11 * sc;
              ctx.lineTo(hx + Math.cos(ang) * dist - Math.sin(ang) * jit, hy + Math.sin(ang) * dist + Math.cos(ang) * jit);
            }
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneDoom": {
          // Full Vector Portrait: Doctor Doom Hooded Cloak, Sculpted Steel Mask, Glowing Emerald Eyes & Mystic Hex Runes
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.3, cy = H * 0.54 + py * 0.3;
          const pulse = 0.88 + 0.12 * Math.sin(t * 2.4);
          ctx.save(); ctx.translate(cx, cy);
          // Rotating Latverian emerald arcane hex circle behind Doom
          radialBloom(ctx, 0, -24 * sc, 185 * sc * pulse, "rgba(16, 185, 129, 0.24)");
          ctx.save(); ctx.translate(0, -24 * sc); ctx.rotate(t * 0.16);
          ctx.strokeStyle = "rgba(52, 211, 153, 0.34)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath(); ctx.arc(0, 0, 128 * sc, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2 + k * (Math.PI / 6);
              i === 0 ? ctx.moveTo(Math.cos(a) * 116 * sc, Math.sin(a) * 116 * sc) : ctx.lineTo(Math.cos(a) * 116 * sc, Math.sin(a) * 116 * sc);
            }
            ctx.stroke();
          }
          ctx.restore();
          // Deep Emerald-Black Hooded Cloak & Armored Shoulders
          ctx.fillStyle = "#042016"; ctx.strokeStyle = "rgba(52, 211, 153, 0.45)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-125 * sc, 155 * sc); ctx.quadraticCurveTo(-110 * sc, 32 * sc, -62 * sc, -6 * sc);
          ctx.quadraticCurveTo(-78 * sc, -96 * sc, 0, -134 * sc);
          ctx.quadraticCurveTo(78 * sc, -96 * sc, 62 * sc, -6 * sc);
          ctx.quadraticCurveTo(110 * sc, 32 * sc, 125 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Inner dark shadow under hood
          ctx.fillStyle = "#020b08";
          ctx.beginPath();
          ctx.moveTo(-54 * sc, -18 * sc); ctx.quadraticCurveTo(-56 * sc, -98 * sc, 0, -112 * sc);
          ctx.quadraticCurveTo(56 * sc, -98 * sc, 54 * sc, -18 * sc);
          ctx.quadraticCurveTo(0, 26 * sc, -54 * sc, -18 * sc); ctx.fill();
          // Sculpted Metallic Steel Doom Mask
          const mg = ctx.createLinearGradient(-42 * sc, -90 * sc, 42 * sc, 10 * sc);
          mg.addColorStop(0, "#1e293b"); mg.addColorStop(0.5, "#64748b"); mg.addColorStop(1, "#0f172a");
          ctx.fillStyle = mg; ctx.strokeStyle = "rgba(110, 231, 183, 0.62)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -76 * sc); ctx.lineTo(0, -96 * sc); ctx.lineTo(36 * sc, -76 * sc);
          ctx.lineTo(38 * sc, -24 * sc); ctx.lineTo(24 * sc, 8 * sc); ctx.lineTo(0, 18 * sc);
          ctx.lineTo(-24 * sc, 8 * sc); ctx.lineTo(-38 * sc, -24 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Rivets & Brow Ridge
          ctx.strokeStyle = "rgba(15, 23, 42, 0.85)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.moveTo(-34 * sc, -62 * sc); ctx.lineTo(0, -52 * sc); ctx.lineTo(34 * sc, -62 * sc); ctx.stroke();
          // Glowing Emerald Eyes inside dark recessed eye sockets
          ctx.fillStyle = "#020617";
          ctx.beginPath(); ctx.moveTo(-28 * sc, -54 * sc); ctx.lineTo(-7 * sc, -48 * sc); ctx.lineTo(-10 * sc, -38 * sc); ctx.lineTo(-26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(28 * sc, -54 * sc); ctx.lineTo(7 * sc, -48 * sc); ctx.lineTo(10 * sc, -38 * sc); ctx.lineTo(26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          radialBloom(ctx, -17 * sc, -46 * sc, 18 * sc * pulse, "rgba(52, 211, 153, 0.85)");
          radialBloom(ctx, 17 * sc, -46 * sc, 18 * sc * pulse, "rgba(52, 211, 153, 0.85)");
          ctx.fillStyle = "#a7f3d0";
          ctx.beginPath(); ctx.ellipse(-17 * sc, -46 * sc, 6.5 * sc, 2.8 * sc, 0.15, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(17 * sc, -46 * sc, 6.5 * sc, 2.8 * sc, -0.15, 0, Math.PI * 2); ctx.fill();
          // Metallic Mouth Grille Vents
          ctx.fillStyle = "#020617";
          for (let v = -2; v <= 2; v++) ctx.fillRect((v * 7 - 2) * sc, -14 * sc, 4 * sc, 18 * sc);
          // Twin Gold Cloak Clasps
          ctx.fillStyle = "#d97706";
          ctx.beginPath(); ctx.arc(-44 * sc, 36 * sc, 9 * sc, 0, Math.PI * 2); ctx.arc(44 * sc, 36 * sc, 9 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneWanda": {
          // Full Vector Silhouette: Scarlet Witch with Iconic Red Tiara Crown, Flowing Cloak & Channeling Chaos Hex Orbs
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.77 + px * 0.35, cy = H * 0.56 + py * 0.35;
          const hover = Math.sin(t * 1.8) * 7 * sc;
          ctx.save(); ctx.translate(cx, cy + hover);
          radialBloom(ctx, 0, -20 * sc, 210 * sc, "rgba(220, 38, 38, 0.28)");
          // Swirling Chaos Hex Rings behind Wanda
          for (let ring = 0; ring < 2; ring++) {
            ctx.save(); ctx.translate(0, -25 * sc); ctx.rotate(t * (ring === 0 ? 0.35 : -0.45));
            const rr = (96 + ring * 38) * sc;
            ctx.strokeStyle = ring === 0 ? "rgba(252, 165, 165, 0.55)" : "rgba(239, 68, 68, 0.38)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              i === 0 ? ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
            }
            ctx.stroke(); ctx.restore();
          }
          // Flowing Silhouette Dress & Outstretched Arms
          ctx.fillStyle = "#1a0308"; ctx.strokeStyle = "rgba(248, 113, 113, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-66 * sc, 155 * sc); ctx.quadraticCurveTo(-36 * sc, 45 * sc, -24 * sc, -12 * sc);
          ctx.lineTo(-98 * sc, -6 * sc); ctx.lineTo(-94 * sc, -20 * sc); ctx.lineTo(-24 * sc, -34 * sc);
          ctx.lineTo(24 * sc, -34 * sc); ctx.lineTo(94 * sc, -20 * sc); ctx.lineTo(98 * sc, -6 * sc);
          ctx.lineTo(24 * sc, -12 * sc); ctx.quadraticCurveTo(36 * sc, 45 * sc, 66 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Flowing Hair & Head Silhouette
          ctx.fillStyle = "#1a0308";
          ctx.beginPath(); ctx.arc(0, -64 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          // Iconic Crimson Scarlet Witch Tiara Crown!
          ctx.fillStyle = "#ef4444"; ctx.strokeStyle = "#fecaca"; ctx.lineWidth = 1.4 * sc;
          ctx.beginPath();
          ctx.moveTo(-24 * sc, -68 * sc); ctx.lineTo(-30 * sc, -104 * sc); ctx.lineTo(-8 * sc, -82 * sc);
          ctx.lineTo(0, -94 * sc); ctx.lineTo(8 * sc, -82 * sc); ctx.lineTo(30 * sc, -104 * sc);
          ctx.lineTo(24 * sc, -68 * sc); ctx.lineTo(0, -75 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Glowing Red Eyes
          ctx.fillStyle = "#fecaca"; ctx.fillRect(-10 * sc, -66 * sc, 6 * sc, 2.5 * sc); ctx.fillRect(4 * sc, -66 * sc, 6 * sc, 2.5 * sc);
          // Twin Glowing Chaos Magic Orbs in Outstretched Hands
          for (const side of [-1, 1]) {
            const ox = side * 102 * sc, oy = -14 * sc;
            radialBloom(ctx, ox, oy, 46 * sc, "rgba(239, 68, 68, 0.65)");
            ctx.fillStyle = "#fecaca"; ctx.beginPath(); ctx.arc(ox, oy, 9 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = "rgba(248, 113, 113, 0.85)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.arc(ox, oy, 18 * sc, t * 3 * side, t * 3 * side + Math.PI * 1.4); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneMoonKnight": {
          // Full Vector Scene: Hooded White-Caped Moon Knight Standing Before Crisp Silver Crescent Moon & Egyptian Pyramids
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.77 + px * 0.3, cy = H * 0.52 + py * 0.3;
          ctx.save();
          // Egyptian Pyramids on horizon
          ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
          ctx.beginPath(); ctx.moveTo(W * 0.04, H); ctx.lineTo(W * 0.18, H * 0.72); ctx.lineTo(W * 0.32, H); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(W * 0.24, H); ctx.lineTo(W * 0.35, H * 0.79); ctx.lineTo(W * 0.46, H); ctx.closePath(); ctx.fill();
          // Huge Crisp True-Vector Silver Crescent Moon behind Moon Knight
          const mr = 94 * sc;
          radialBloom(ctx, cx, cy - 30 * sc, mr * 2.8, "rgba(226, 232, 240, 0.20)");
          ctx.save(); ctx.translate(cx, cy - 30 * sc); ctx.rotate(-0.32);
          ctx.fillStyle = "#f1f5f9";
          ctx.beginPath();
          ctx.arc(0, 0, mr, Math.PI * 0.25, Math.PI * 1.75, false);
          ctx.arc(mr * 0.38, 0, mr * 0.82, Math.PI * 1.62, Math.PI * 0.38, true);
          ctx.closePath(); ctx.fill(); ctx.restore();
          // Moon Knight Hooded White Cloak & Standing Silhouette
          ctx.save(); ctx.translate(cx, cy + 28 * sc);
          // Flowing crescent-shaped white cape
          ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
          ctx.beginPath();
          ctx.moveTo(-92 * sc, 130 * sc); ctx.quadraticCurveTo(-72 * sc, 10 * sc, -34 * sc, -48 * sc);
          ctx.quadraticCurveTo(0, -104 * sc, 34 * sc, -48 * sc);
          ctx.quadraticCurveTo(72 * sc, 10 * sc, 92 * sc, 130 * sc);
          ctx.quadraticCurveTo(0, 108 * sc, -92 * sc, 130 * sc); ctx.fill();
          // Dark shadowed face inside white hood + glowing white eyes
          ctx.fillStyle = "#090d1a";
          ctx.beginPath(); ctx.moveTo(-20 * sc, -52 * sc); ctx.lineTo(0, -84 * sc); ctx.lineTo(20 * sc, -52 * sc); ctx.lineTo(0, -26 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#ffffff";
          ctx.beginPath(); ctx.ellipse(-7 * sc, -56 * sc, 4.5 * sc, 2 * sc, 0.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(7 * sc, -56 * sc, 4.5 * sc, 2 * sc, -0.2, 0, Math.PI * 2); ctx.fill();
          // Silver crescent emblem on chest
          ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(0, 8 * sc, 12 * sc, 0.4, Math.PI * 1.6); ctx.stroke();
          ctx.restore();
          // 3 Orbiting Silver Crescent Darts
          for (let d = 0; d < 3; d++) {
            const ang = t * 0.72 + (d * Math.PI * 2) / 3;
            const dx = cx + Math.cos(ang) * 135 * sc, dy = cy - 18 * sc + Math.sin(ang) * 82 * sc;
            ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang + Math.PI / 2);
            ctx.strokeStyle = "rgba(248, 250, 252, 0.85)"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.arc(0, 0, 11 * sc, -1.1, 1.1); ctx.stroke(); ctx.restore();
          }
          ctx.restore();
          break;
        }
        case "sceneBlackPanther": {
          // Full Vector Portrait: Wakandan Black Panther Cowl, Glowing Purple Kinetic Eyes, Claw-Tooth Necklace & Vibranium Hex
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const hexR = 30 * sc, dx = hexR * 1.732, dy = hexR * 1.5;
          ctx.save();
          // Vibranium kinetic hex-weave across right half
          for (let row = -1; row < Math.ceil(H / dy) + 1; row++) {
            for (let col = Math.floor((W * 0.42) / dx); col < Math.ceil(W / dx) + 2; col++) {
              const hx = col * dx + (row % 2 ? dx * 0.5 : 0);
              const hy = row * dy;
              const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - Math.hypot(hx - W * 0.78, hy - H * 0.52) * 0.015);
              if (wave < 0.36) continue;
              ctx.strokeStyle = `rgba(168, 85, 247, ${((wave - 0.36) * 0.38).toFixed(3)})`; ctx.lineWidth = 1.2 * sc;
              ctx.beginPath();
              for (let i = 0; i <= 6; i++) {
                const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
                i === 0 ? ctx.moveTo(hx + Math.cos(a) * hexR * 0.9, hy + Math.sin(a) * hexR * 0.9) : ctx.lineTo(hx + Math.cos(a) * hexR * 0.9, hy + Math.sin(a) * hexR * 0.9);
              }
              ctx.stroke();
            }
          }
          const cx = W * 0.78 + px * 0.3, cy = H * 0.56 + py * 0.3;
          const pulse = 0.85 + 0.15 * Math.sin(t * 3.0);
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, -25 * sc, 180 * sc * pulse, "rgba(168, 85, 247, 0.28)");
          // Armored Panther Shoulders
          ctx.fillStyle = "#0b0714"; ctx.strokeStyle = "rgba(192, 132, 252, 0.58)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-116 * sc, 155 * sc); ctx.lineTo(-92 * sc, 28 * sc); ctx.lineTo(-34 * sc, 4 * sc);
          ctx.lineTo(34 * sc, 4 * sc); ctx.lineTo(92 * sc, 28 * sc); ctx.lineTo(116 * sc, 155 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Silver Vibranium Claw-Tooth Necklace!
          ctx.fillStyle = "#e2e8f0";
          for (let k = -4; k <= 4; k++) {
            const a = (k / 5) * 1.1;
            const nx = Math.sin(a) * 58 * sc, ny = 22 * sc + Math.cos(a) * 28 * sc;
            ctx.beginPath(); ctx.moveTo(nx - 3.5 * sc, ny - 6 * sc); ctx.lineTo(nx + 3.5 * sc, ny - 6 * sc); ctx.lineTo(nx, ny + 12 * sc); ctx.closePath(); ctx.fill();
          }
          // Fierce Panther Cowl with Pointed Ears
          ctx.fillStyle = "#110a1e"; ctx.strokeStyle = "rgba(216, 180, 254, 0.72)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-38 * sc, -66 * sc); ctx.lineTo(-42 * sc, -118 * sc); ctx.lineTo(-16 * sc, -94 * sc);
          ctx.lineTo(16 * sc, -94 * sc); ctx.lineTo(42 * sc, -118 * sc); ctx.lineTo(38 * sc, -66 * sc);
          ctx.lineTo(44 * sc, -26 * sc); ctx.lineTo(24 * sc, 10 * sc); ctx.lineTo(0, 20 * sc);
          ctx.lineTo(-24 * sc, 10 * sc); ctx.lineTo(-44 * sc, -26 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Glowing Purple Kinetic Eyes & Vibranium Mask Markings
          radialBloom(ctx, -18 * sc, -50 * sc, 18 * sc * pulse, "rgba(192, 132, 252, 0.85)");
          radialBloom(ctx, 18 * sc, -50 * sc, 18 * sc * pulse, "rgba(192, 132, 252, 0.85)");
          ctx.fillStyle = "#f3e8ff";
          ctx.beginPath(); ctx.moveTo(-29 * sc, -56 * sc); ctx.lineTo(-8 * sc, -48 * sc); ctx.lineTo(-22 * sc, -44 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(29 * sc, -56 * sc); ctx.lineTo(8 * sc, -48 * sc); ctx.lineTo(22 * sc, -44 * sc); ctx.closePath(); ctx.fill();
          // Kinetic Purple Claw Slash Arcs
          for (let c = -1; c <= 1; c++) {
            ctx.strokeStyle = `rgba(216, 180, 254, ${(0.55 * pulse).toFixed(2)})`; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath();
            ctx.moveTo(-125 * sc + c * 16 * sc, -90 * sc + c * 14 * sc);
            ctx.quadraticCurveTo(-50 * sc + c * 12 * sc, -15 * sc, -10 * sc + c * 16 * sc, 65 * sc + c * 12 * sc);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneBatman": {
          // Full Vector Scene: Caped Batman Silhouette Perched on Gotham Rooftop + Sweeping Bat-Signal Spotlight
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const sx = W * 0.24 + Math.sin(t * 0.42) * 38 * sc, sy = H * 0.25 + Math.cos(t * 0.34) * 14 * sc, sr = 54 * sc;
          ctx.save();
          // Sweeping Bat-Signal Beam
          const beam = ctx.createLinearGradient(W * 0.08, H * 0.96, sx, sy);
          beam.addColorStop(0, "rgba(250, 204, 21, 0.04)"); beam.addColorStop(1, "rgba(254, 240, 138, 0.24)");
          ctx.fillStyle = beam;
          ctx.beginPath(); ctx.moveTo(W * 0.06, H); ctx.lineTo(sx - sr, sy - sr * 0.2); ctx.lineTo(sx + sr, sy + sr * 0.3); ctx.lineTo(W * 0.12, H); ctx.closePath(); ctx.fill();
          radialBloom(ctx, sx, sy, sr * 2.2, "rgba(250, 204, 21, 0.20)");
          ctx.fillStyle = "rgba(254, 240, 138, 0.26)"; ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.68, -0.18, 0, Math.PI * 2); ctx.fill();
          // Gotham City Skyline Silhouettes
          const blds = [[0,0.24,0.11],[0.10,0.32,0.09],[0.18,0.19,0.12],[0.29,0.27,0.09],[0.54,0.20,0.11],[0.64,0.29,0.10],[0.73,0.18,0.16],[0.88,0.30,0.13]];
          ctx.fillStyle = "rgba(7, 10, 18, 0.92)";
          for (const [bx, bh, bw] of blds) ctx.fillRect(bx * W, H * (1 - bh), bw * W, H * bh);
          // Caped Batman Silhouette Standing on Right Rooftop!
          const bx = W * 0.80, by = H * 0.72;
          ctx.save(); ctx.translate(bx, by);
          // Billowing Scalloped Cape
          ctx.fillStyle = "#03050a"; ctx.strokeStyle = "rgba(148, 163, 184, 0.36)"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath();
          ctx.moveTo(-26 * sc, -66 * sc);
          ctx.quadraticCurveTo(-96 * sc + Math.sin(t * 2.2) * 10 * sc, 10 * sc, -112 * sc + Math.cos(t * 1.8) * 8 * sc, 118 * sc);
          ctx.lineTo(-68 * sc, 96 * sc); ctx.lineTo(-32 * sc, 122 * sc); ctx.lineTo(0, 102 * sc);
          ctx.lineTo(34 * sc, 122 * sc); ctx.lineTo(74 * sc, 106 * sc);
          ctx.quadraticCurveTo(64 * sc, 10 * sc, 28 * sc, -66 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Pointed Batman Cowl Head + Glowing White Eyes
          ctx.fillStyle = "#03050a";
          ctx.beginPath();
          ctx.moveTo(-16 * sc, -76 * sc); ctx.lineTo(-18 * sc, -116 * sc); ctx.lineTo(-7 * sc, -96 * sc);
          ctx.lineTo(7 * sc, -96 * sc); ctx.lineTo(18 * sc, -116 * sc); ctx.lineTo(16 * sc, -76 * sc);
          ctx.lineTo(12 * sc, -62 * sc); ctx.lineTo(-12 * sc, -62 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath(); ctx.moveTo(-11 * sc, -84 * sc); ctx.lineTo(-3 * sc, -81 * sc); ctx.lineTo(-10 * sc, -79 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(11 * sc, -84 * sc); ctx.lineTo(3 * sc, -81 * sc); ctx.lineTo(10 * sc, -79 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneSuperman": {
          // Full Vector Scene: Hovering Caped Superman Silhouette + Radiant Golden Solar Corona + Glowing Crimson Eyes
          const sc = Math.max(0.42, Math.min(1.22, minDim / 680));
          const cx = W * 0.78 + px * 0.3, cy = H * 0.50 + py * 0.3 + Math.sin(t * 1.6) * 8 * sc;
          ctx.save();
          // Radiant Golden Yellow-Sun Corona behind Superman
          radialBloom(ctx, cx, cy - 30 * sc, 210 * sc, "rgba(250, 204, 21, 0.24)");
          radialBloom(ctx, cx, cy - 30 * sc, 110 * sc, "rgba(239, 68, 68, 0.18)");
          ctx.save(); ctx.translate(cx, cy - 30 * sc); ctx.rotate(t * 0.12);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2, len = (110 + (i % 2) * 55) * sc;
            const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
            g.addColorStop(0, "rgba(254, 240, 138, 0.45)"); g.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.strokeStyle = g; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * 32 * sc, Math.sin(a) * 32 * sc); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
          }
          ctx.restore();
          // Hovering Superman Silhouette & Flowing Red Cape
          ctx.save(); ctx.translate(cx, cy);
          ctx.fillStyle = "rgba(185, 28, 28, 0.85)";
          ctx.beginPath();
          ctx.moveTo(-26 * sc, -42 * sc); ctx.quadraticCurveTo(-86 * sc + Math.sin(t * 2.4) * 12 * sc, 35 * sc, -105 * sc, 135 * sc);
          ctx.lineTo(48 * sc, 135 * sc); ctx.quadraticCurveTo(42 * sc, 35 * sc, 26 * sc, -42 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#0a1633"; ctx.strokeStyle = "rgba(96, 165, 250, 0.55)"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, 135 * sc); ctx.lineTo(-42 * sc, -26 * sc); ctx.lineTo(-16 * sc, -46 * sc);
          ctx.lineTo(16 * sc, -46 * sc); ctx.lineTo(42 * sc, -26 * sc); ctx.lineTo(36 * sc, 135 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Head + Glowing Crimson Heat-Vision Eyes!
          ctx.fillStyle = "#0a1633"; ctx.beginPath(); ctx.arc(0, -68 * sc, 20 * sc, 0, Math.PI * 2); ctx.fill();
          radialBloom(ctx, -7 * sc, -70 * sc, 14 * sc, "rgba(239, 68, 68, 0.90)");
          radialBloom(ctx, 7 * sc, -70 * sc, 14 * sc, "rgba(239, 68, 68, 0.90)");
          ctx.fillStyle = "#fecaca"; ctx.fillRect(-11 * sc, -72 * sc, 6 * sc, 3 * sc); ctx.fillRect(5 * sc, -72 * sc, 6 * sc, 3 * sc);
          // Glowing Kryptonian Chest Diamond Crest
          ctx.fillStyle = "rgba(239, 68, 68, 0.85)"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-16 * sc, -16 * sc); ctx.lineTo(16 * sc, -16 * sc); ctx.lineTo(22 * sc, -6 * sc); ctx.lineTo(0, 18 * sc); ctx.lineTo(-22 * sc, -6 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneFlash": {
          // Upgraded Dynamic Sprinting Flash Bust with Sculpted Cowl, Chin Strap, Winged Ear-Bolts & Speed Force Trails
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          ctx.save();
          for (let b = 0; b < 7; b++) {
            const baseY = H * (0.14 + b * 0.13), phase = t * (5.2 + b * 0.7) + b * 2.1;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(250, 204, 21, 0.54)" : "rgba(248, 113, 113, 0.36)";
            ctx.lineWidth = (b % 2 === 0 ? 2.1 : 1.3) * sc;
            ctx.beginPath();
            for (let s = 0; s <= 14; s++) {
              const x = (s / 14) * W, y = baseY + Math.sin(phase + s * 1.4) * 12 * sc;
              s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          const cx = W * 0.77 + Math.sin(t * 9) * 1.8 * sc, cy = H * 0.56;
          ctx.translate(cx, cy); ctx.rotate(0.11);
          radialBloom(ctx, 0, -10 * sc, 185 * sc, "rgba(239, 68, 68, 0.34)");
          // Speedster Sculpted Shoulders & Chest
          const suitGrad = ctx.createLinearGradient(-75 * sc, -30 * sc, 75 * sc, 120 * sc);
          suitGrad.addColorStop(0, "#b91c1c"); suitGrad.addColorStop(0.55, "#7f1d1d"); suitGrad.addColorStop(1, "#450a0a");
          ctx.fillStyle = suitGrad; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.1 * sc;
          ctx.beginPath();
          ctx.moveTo(-88 * sc, 132 * sc); ctx.quadraticCurveTo(-82 * sc, 18 * sc, -48 * sc, -6 * sc);
          ctx.lineTo(48 * sc, -6 * sc); ctx.quadraticCurveTo(82 * sc, 18 * sc, 88 * sc, 132 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Golden Lightning Seam Piping on Shoulders
          ctx.strokeStyle = "rgba(250, 204, 21, 0.72)"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.moveTo(-64 * sc, 24 * sc); ctx.lineTo(-26 * sc, 6 * sc); ctx.moveTo(64 * sc, 24 * sc); ctx.lineTo(26 * sc, 6 * sc); ctx.stroke();
          // Neck & Sculpted Cowl Head
          ctx.fillStyle = "#7f1d1d"; ctx.fillRect(-16 * sc, -32 * sc, 32 * sc, 28 * sc);
          ctx.beginPath();
          ctx.moveTo(-30 * sc, -58 * sc); ctx.quadraticCurveTo(-30 * sc, -98 * sc, 0, -98 * sc);
          ctx.quadraticCurveTo(30 * sc, -98 * sc, 30 * sc, -58 * sc);
          ctx.lineTo(22 * sc, -26 * sc); ctx.lineTo(0, -18 * sc); ctx.lineTo(-22 * sc, -26 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Exposed Lower Jaw & Chin
          ctx.fillStyle = "#d6a582";
          ctx.beginPath(); ctx.moveTo(-16 * sc, -44 * sc); ctx.lineTo(16 * sc, -44 * sc); ctx.lineTo(12 * sc, -24 * sc); ctx.lineTo(0, -19 * sc); ctx.lineTo(-12 * sc, -24 * sc); ctx.closePath(); ctx.fill();
          // Golden Winged Ear-Bolts
          ctx.fillStyle = "#facc15";
          ctx.beginPath(); ctx.moveTo(-28 * sc, -58 * sc); ctx.lineTo(-56 * sc, -86 * sc); ctx.lineTo(-34 * sc, -70 * sc); ctx.lineTo(-50 * sc, -58 * sc); ctx.lineTo(-28 * sc, -50 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(28 * sc, -58 * sc); ctx.lineTo(56 * sc, -86 * sc); ctx.lineTo(34 * sc, -70 * sc); ctx.lineTo(50 * sc, -58 * sc); ctx.lineTo(28 * sc, -50 * sc); ctx.closePath(); ctx.fill();
          // Glowing Speed Force Eyes
          ctx.fillStyle = "#fef08a";
          ctx.beginPath(); ctx.moveTo(-19 * sc, -64 * sc); ctx.lineTo(-5 * sc, -60 * sc); ctx.lineTo(-16 * sc, -56 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(19 * sc, -64 * sc); ctx.lineTo(5 * sc, -60 * sc); ctx.lineTo(16 * sc, -56 * sc); ctx.closePath(); ctx.fill();
          // Chest White Circle + Golden Bolt
          ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(0, 38 * sc, 24 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.2 * sc; ctx.stroke();
          ctx.fillStyle = "#eab308";
          ctx.beginPath(); ctx.moveTo(7 * sc, 15 * sc); ctx.lineTo(-12 * sc, 40 * sc); ctx.lineTo(0, 40 * sc); ctx.lineTo(-9 * sc, 61 * sc); ctx.lineTo(14 * sc, 35 * sc); ctx.lineTo(2 * sc, 35 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneAquaman": {
          // Upgraded Heroic Aquaman Bust + Flowing Hair, Golden Scale Pauldrons & Glowing Atlantean Trident
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          ctx.save();
          for (let r = 0; r < 7; r++) {
            const rx = W * (0.08 + r * 0.14) + Math.sin(t * 0.6 + r) * 26 * sc, rw = (34 + (r % 3) * 20) * sc;
            const g = ctx.createLinearGradient(rx, 0, rx + 70 * sc, H * 0.85);
            g.addColorStop(0, "rgba(45, 212, 191, 0.16)"); g.addColorStop(1, "rgba(6, 182, 212, 0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + rw, 0); ctx.lineTo(rx + rw * 2.3, H); ctx.lineTo(rx - rw * 0.4, H); ctx.closePath(); ctx.fill();
          }
          const cx = W * 0.76, cy = H * 0.60;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 18 * sc, -30 * sc, 190 * sc, "rgba(20, 184, 166, 0.24)");
          // Ocean Rock Base
          ctx.fillStyle = "#04161e";
          ctx.beginPath(); ctx.moveTo(-130 * sc, 145 * sc); ctx.lineTo(-78 * sc, 78 * sc); ctx.lineTo(75 * sc, 72 * sc); ctx.lineTo(135 * sc, 145 * sc); ctx.closePath(); ctx.fill();
          // Golden Scale Armor Shoulders & Torso
          const goldGrad = ctx.createLinearGradient(-72 * sc, -25 * sc, 72 * sc, 95 * sc);
          goldGrad.addColorStop(0, "#f59e0b"); goldGrad.addColorStop(0.55, "#b45309"); goldGrad.addColorStop(1, "#78350f");
          ctx.fillStyle = goldGrad; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-78 * sc, 95 * sc); ctx.quadraticCurveTo(-84 * sc, 12 * sc, -46 * sc, -14 * sc);
          ctx.lineTo(46 * sc, -14 * sc); ctx.quadraticCurveTo(84 * sc, 12 * sc, 78 * sc, 95 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Emerald Atlantean Belt & Armor V-Trim
          ctx.fillStyle = "#047857";
          ctx.beginPath(); ctx.moveTo(-48 * sc, 42 * sc); ctx.lineTo(0, 62 * sc); ctx.lineTo(48 * sc, 42 * sc); ctx.lineTo(54 * sc, 95 * sc); ctx.lineTo(-54 * sc, 95 * sc); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-14 * sc, 54 * sc); ctx.lineTo(0, 40 * sc); ctx.lineTo(14 * sc, 54 * sc); ctx.stroke();
          // Flowing Wild Hair & Bearded Heroic Head
          ctx.fillStyle = "#292524";
          ctx.beginPath();
          ctx.moveTo(-44 * sc, -16 * sc); ctx.quadraticCurveTo(-52 * sc, -66 * sc, -26 * sc, -96 * sc);
          ctx.quadraticCurveTo(0, -110 * sc, 28 * sc, -94 * sc); ctx.quadraticCurveTo(50 * sc, -64 * sc, 42 * sc, -14 * sc);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#c28c64";
          ctx.beginPath(); ctx.ellipse(0, -56 * sc, 22 * sc, 28 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#292524";
          ctx.beginPath(); ctx.moveTo(-21 * sc, -48 * sc); ctx.quadraticCurveTo(0, -24 * sc, 21 * sc, -48 * sc); ctx.lineTo(16 * sc, -26 * sc); ctx.lineTo(0, -18 * sc); ctx.lineTo(-16 * sc, -26 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.fillRect(-11 * sc, -62 * sc, 6 * sc, 2.8 * sc); ctx.fillRect(5 * sc, -62 * sc, 6 * sc, 2.8 * sc);
          // Glowing Golden 5-Prong Atlantean Trident Held Diagonally
          const tx = 66 * sc;
          radialBloom(ctx, tx, -96 * sc, 82 * sc, "rgba(250, 204, 21, 0.34)");
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4.2 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(tx, -144 * sc); ctx.lineTo(tx, 108 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx - 30 * sc, -120 * sc); ctx.quadraticCurveTo(tx - 30 * sc, -78 * sc, tx, -76 * sc); ctx.quadraticCurveTo(tx + 30 * sc, -78 * sc, tx + 30 * sc, -120 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx - 15 * sc, -126 * sc); ctx.lineTo(tx - 10 * sc, -82 * sc); ctx.moveTo(tx + 15 * sc, -126 * sc); ctx.lineTo(tx + 10 * sc, -82 * sc); ctx.stroke();
          ctx.restore();
          for (let b = 0; b < 22; b++) {
            const life = (t * (0.14 + (b % 4) * 0.04) + b / 22) % 1;
            const bx = ((b * 0.618) % 1) * W + Math.sin(t * 1.8 + b) * 14 * sc, by = H * (1.05 - life * 1.15);
            ctx.strokeStyle = "rgba(153, 246, 228, 0.48)"; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(bx, by, (3 + (b % 5) * 1.6) * sc, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneHulk": {
          // Upgraded Muscular Hulk Portrait: Sculpted Traps, Pecs, Fierce Brow, Wild Dark Hair, Clenched Roar & Gamma Veins
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          const cx = W * 0.77, cy = H * 0.60;
          const shake = Math.sin(t * 6.5) * 1.4 * sc;
          ctx.save(); ctx.translate(cx + shake, cy);
          for (let r = 0; r < 3; r++) {
            const p = (t * 0.35 + r / 3) % 1;
            ctx.strokeStyle = `rgba(34, 197, 94, ${((1 - p) * 0.48).toFixed(3)})`; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath(); ctx.arc(0, -18 * sc, (48 + p * 185) * sc, 0, Math.PI * 2); ctx.stroke();
          }
          radialBloom(ctx, 0, -24 * sc, 210 * sc, "rgba(34, 197, 94, 0.30)");
          // Massive Sculpted Traps & Broad Shoulders
          const skinGrad = ctx.createLinearGradient(-120 * sc, -90 * sc, 120 * sc, 130 * sc);
          skinGrad.addColorStop(0, "#15803d"); skinGrad.addColorStop(0.5, "#166534"); skinGrad.addColorStop(1, "#052e16");
          ctx.fillStyle = skinGrad; ctx.strokeStyle = "rgba(134, 239, 172, 0.75)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          ctx.moveTo(-134 * sc, 140 * sc); ctx.quadraticCurveTo(-142 * sc, 26 * sc, -104 * sc, -22 * sc);
          ctx.quadraticCurveTo(-68 * sc, -66 * sc, -34 * sc, -68 * sc); ctx.lineTo(34 * sc, -68 * sc);
          ctx.quadraticCurveTo(68 * sc, -66 * sc, 104 * sc, -22 * sc); ctx.quadraticCurveTo(142 * sc, 26 * sc, 134 * sc, 140 * sc);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Sculpted Chest Muscle & Collarbone Lines
          ctx.strokeStyle = "rgba(74, 222, 128, 0.52)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-82 * sc, 28 * sc); ctx.quadraticCurveTo(-42 * sc, 48 * sc, -4 * sc, 30 * sc); ctx.moveTo(82 * sc, 28 * sc); ctx.quadraticCurveTo(42 * sc, 48 * sc, 4 * sc, 30 * sc); ctx.moveTo(0, -14 * sc); ctx.lineTo(0, 62 * sc); ctx.stroke();
          // Hulk Head & Heavy Jaw
          ctx.fillStyle = "#16a34a"; ctx.strokeStyle = "#86efac"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-34 * sc, -98 * sc); ctx.lineTo(34 * sc, -98 * sc); ctx.lineTo(38 * sc, -52 * sc);
          ctx.lineTo(24 * sc, -32 * sc); ctx.lineTo(-24 * sc, -32 * sc); ctx.lineTo(-38 * sc, -52 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Wild Dark Hair Crown
          ctx.fillStyle = "#05190d";
          ctx.beginPath();
          ctx.moveTo(-38 * sc, -84 * sc); ctx.lineTo(-42 * sc, -112 * sc); ctx.lineTo(-22 * sc, -124 * sc);
          ctx.lineTo(-8 * sc, -116 * sc); ctx.lineTo(8 * sc, -126 * sc); ctx.lineTo(26 * sc, -116 * sc);
          ctx.lineTo(42 * sc, -108 * sc); ctx.lineTo(36 * sc, -84 * sc); ctx.lineTo(14 * sc, -96 * sc); ctx.lineTo(-14 * sc, -96 * sc); ctx.closePath(); ctx.fill();
          // Fierce Furrowed Brow + Glowing Gamma Eyes + Clenched Teeth
          ctx.strokeStyle = "#052e16"; ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.moveTo(-24 * sc, -84 * sc); ctx.lineTo(-4 * sc, -76 * sc); ctx.moveTo(24 * sc, -84 * sc); ctx.lineTo(4 * sc, -76 * sc); ctx.stroke();
          radialBloom(ctx, -14 * sc, -74 * sc, 14 * sc, "rgba(187, 247, 208, 0.92)");
          radialBloom(ctx, 14 * sc, -74 * sc, 14 * sc, "rgba(187, 247, 208, 0.92)");
          ctx.fillStyle = "#ecfdf5"; ctx.fillRect(-20 * sc, -76 * sc, 11 * sc, 4 * sc); ctx.fillRect(9 * sc, -76 * sc, 11 * sc, 4 * sc);
          ctx.fillStyle = "#dcfce7"; ctx.fillRect(-18 * sc, -50 * sc, 36 * sc, 8 * sc);
          ctx.strokeStyle = "#052e16"; ctx.lineWidth = 1.4 * sc; ctx.strokeRect(-18 * sc, -50 * sc, 36 * sc, 8 * sc);
          ctx.restore();
          break;
        }
        case "sceneThanos": {
          // Upgraded Armored Titan Portrait: Gold Battle Pauldrons, Ribbed Chin, Crested Helmet & 6 Orbiting Infinity Stones
          const sc = Math.max(0.44, Math.min(1.24, minDim / 680));
          const cx = W * 0.77, cy = H * 0.58;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, -25 * sc, 215 * sc, "rgba(168, 85, 247, 0.30)");
          // Armored Titan Torso + Heavy Layered Gold Pauldrons
          const armorGrad = ctx.createLinearGradient(-115 * sc, -20 * sc, 115 * sc, 140 * sc);
          armorGrad.addColorStop(0, "#3b1d5e"); armorGrad.addColorStop(0.55, "#1e1035"); armorGrad.addColorStop(1, "#0f0720");
          ctx.fillStyle = armorGrad; ctx.strokeStyle = "#eab308"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath();
          ctx.moveTo(-112 * sc, 145 * sc); ctx.lineTo(-104 * sc, 12 * sc); ctx.lineTo(-46 * sc, -20 * sc);
          ctx.lineTo(46 * sc, -20 * sc); ctx.lineTo(104 * sc, 12 * sc); ctx.lineTo(112 * sc, 145 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Gold Shoulder Pauldrons & Chest V-Plate
          ctx.fillStyle = "#ca8a04";
          ctx.beginPath(); ctx.moveTo(-118 * sc, 38 * sc); ctx.quadraticCurveTo(-116 * sc, -18 * sc, -52 * sc, -22 * sc); ctx.lineTo(-44 * sc, 16 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(118 * sc, 38 * sc); ctx.quadraticCurveTo(116 * sc, -18 * sc, 52 * sc, -22 * sc); ctx.lineTo(44 * sc, 16 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-46 * sc, -12 * sc); ctx.lineTo(0, 48 * sc); ctx.lineTo(46 * sc, -12 * sc); ctx.lineTo(28 * sc, 86 * sc); ctx.lineTo(0, 108 * sc); ctx.lineTo(-28 * sc, 86 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Titan Head with Ribbed Chin
          ctx.fillStyle = "#6b21a8"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(-36 * sc, -96 * sc); ctx.lineTo(36 * sc, -96 * sc); ctx.lineTo(38 * sc, -48 * sc);
          ctx.lineTo(22 * sc, -24 * sc); ctx.lineTo(-22 * sc, -24 * sc); ctx.lineTo(-38 * sc, -48 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Iconic Vertical Ribbed Chin Lines
          ctx.strokeStyle = "rgba(30, 10, 50, 0.72)"; ctx.lineWidth = 1.6 * sc;
          for (let g = -12; g <= 12; g += 6) {
            ctx.beginPath(); ctx.moveTo(g * sc, -40 * sc); ctx.lineTo(g * sc * 0.85, -25 * sc); ctx.stroke();
          }
          // Golden Crested Warlord Helmet
          ctx.fillStyle = "#eab308";
          ctx.beginPath();
          ctx.moveTo(-40 * sc, -76 * sc); ctx.quadraticCurveTo(-38 * sc, -116 * sc, 0, -118 * sc);
          ctx.quadraticCurveTo(38 * sc, -116 * sc, 40 * sc, -76 * sc); ctx.lineTo(22 * sc, -82 * sc);
          ctx.lineTo(0, -64 * sc); ctx.lineTo(-22 * sc, -82 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.fillRect(-19 * sc, -70 * sc, 11 * sc, 3.8 * sc); ctx.fillRect(8 * sc, -70 * sc, 11 * sc, 3.8 * sc);
          // 6 Orbiting Glowing Infinity Stones
          const stones = ["#a855f7", "#3b82f6", "#ef4444", "#f97316", "#22c55e", "#facc15"];
          for (let i = 0; i < 6; i++) {
            const a = t * 0.75 + (i / 6) * Math.PI * 2;
            const sx = Math.cos(a) * 110 * sc, sy = -36 * sc + Math.sin(a) * 58 * sc;
            radialBloom(ctx, sx, sy, 24 * sc, stones[i] + "77");
            ctx.fillStyle = stones[i]; ctx.beginPath(); ctx.arc(sx, sy, 6.8 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(sx - 1.8 * sc, sy - 1.8 * sc, 2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneQuantumLab": {
          // Upgraded STEM Quantum Lab: 3D Spinning Atom + 10 Math/Physics/Chemistry Formulas Orbiting Around Atom!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.74, cy = H * 0.48, R = 68 * sc;
          ctx.save();
          // Subtle scientific blueprint hex/grid in background
          ctx.strokeStyle = "rgba(45, 212, 191, 0.06)"; ctx.lineWidth = 1;
          const step = 48 * sc;
          for (let x = 0; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          // Glowing 3D Quantum Atom Core
          radialBloom(ctx, cx, cy, R * 3.4, "rgba(20, 184, 166, 0.22)");
          ctx.save(); ctx.translate(cx, cy);
          for (let o = 0; o < 3; o++) {
            ctx.save(); ctx.rotate((o * Math.PI) / 3 + t * 0.25);
            ctx.strokeStyle = "rgba(94, 234, 212, 0.55)"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(0, 0, R * 1.15, R * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
            const ea = t * (2.2 + o * 0.4) + o * 2.1;
            const ex = Math.cos(ea) * R * 1.15, ey = Math.sin(ea) * R * 0.42;
            ctx.fillStyle = "#ccfbf1"; ctx.beginPath(); ctx.arc(ex, ey, 4 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = "#5eead4"; ctx.beginPath(); ctx.arc(0, 0, 10 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          // 10 Math, Physics & Chemistry Formulas Actively Orbiting in Smooth Elliptical Paths!
          const formulas = [
            "E = mc²", "F = ma", "PV = nRT", "iℏ ∂ψ/∂t = Ĥψ", "λ = h / p",
            "ΔG = ΔH - TΔS", "∇×E = -∂B/∂t", "∫ eˣ dx = eˣ", "a² + b² = c²", "ΔE·Δt ≥ ℏ/2"
          ];
          ctx.font = `600 ${Math.max(11, Math.round(13 * sc))}px monospace`;
          ctx.textAlign = "center";
          for (let i = 0; i < formulas.length; i++) {
            const orbitRx = (155 + (i % 3) * 85) * sc;
            const orbitRy = (85 + (i % 3) * 48) * sc;
            const ang = t * (0.28 + (i % 3) * 0.08) * (i % 2 === 0 ? 1 : -0.85) + (i / formulas.length) * Math.PI * 2;
            const fx = cx + Math.cos(ang) * orbitRx;
            const fy = cy + Math.sin(ang) * orbitRy;
            const depthAlpha = 0.28 + 0.48 * (0.5 + 0.5 * Math.sin(ang));
            ctx.fillStyle = `rgba(94, 234, 212, ${depthAlpha.toFixed(3)})`;
            ctx.fillText(formulas[i], fx, fy);
          }
          ctx.restore();
          break;
        }
        case "sceneLofiStudy": {
          // Real Cozy Lofi Study Desk (Zero Rain!): Wooden Desk, Warm Brass Lamp Light Cone, Stacked Books, Open Notebook & Pen Cup
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Soft evening window light on left wall
          ctx.fillStyle = "rgba(30, 41, 72, 0.35)"; ctx.strokeStyle = "rgba(148, 163, 184, 0.22)"; ctx.lineWidth = 2 * sc;
          ctx.fillRect(W * 0.06, H * 0.12, 140 * sc, 175 * sc); ctx.strokeRect(W * 0.06, H * 0.12, 140 * sc, 175 * sc);
          ctx.beginPath(); ctx.moveTo(W * 0.06 + 70 * sc, H * 0.12); ctx.lineTo(W * 0.06 + 70 * sc, H * 0.12 + 175 * sc);
          ctx.moveTo(W * 0.06, H * 0.12 + 88 * sc); ctx.lineTo(W * 0.06 + 140 * sc, H * 0.12 + 88 * sc); ctx.stroke();
          // Warm Wooden Study Desk Surface along bottom
          const deskY = H * 0.80;
          const dg = ctx.createLinearGradient(0, deskY, 0, H);
          dg.addColorStop(0, "#3b2314"); dg.addColorStop(1, "#1f120a");
          ctx.fillStyle = dg; ctx.fillRect(0, deskY, W, H - deskY);
          ctx.strokeStyle = "rgba(251, 191, 36, 0.28)"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(0, deskY); ctx.lineTo(W, deskY); ctx.stroke();
          // Warm Brass Desk Lamp on Right + Volumetric Golden Light Cone!
          const lx = W * 0.86, ly = deskY;
          const lampGlow = 0.88 + 0.12 * Math.sin(t * 2.0);
          const cone = ctx.createLinearGradient(lx - 32 * sc, ly - 125 * sc, lx - 140 * sc, ly + 25 * sc);
          cone.addColorStop(0, `rgba(254, 240, 138, ${(0.34 * lampGlow).toFixed(3)})`);
          cone.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = cone;
          ctx.beginPath(); ctx.moveTo(lx - 44 * sc, ly - 118 * sc); ctx.lineTo(lx - 14 * sc, ly - 118 * sc);
          ctx.lineTo(lx + 45 * sc, ly + 28 * sc); ctx.lineTo(lx - 210 * sc, ly + 28 * sc); ctx.closePath(); ctx.fill();
          // Lamp Base, Arm & Shade
          ctx.fillStyle = "#78350f"; ctx.fillRect(lx - 18 * sc, ly - 8 * sc, 48 * sc, 10 * sc);
          ctx.strokeStyle = "#d97706"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(lx + 6 * sc, ly - 8 * sc); ctx.lineTo(lx + 18 * sc, ly - 82 * sc); ctx.lineTo(lx - 24 * sc, ly - 122 * sc); ctx.stroke();
          ctx.fillStyle = "#b45309";
          ctx.beginPath(); ctx.moveTo(lx - 48 * sc, ly - 114 * sc); ctx.lineTo(lx - 22 * sc, ly - 134 * sc); ctx.lineTo(lx - 6 * sc, ly - 114 * sc); ctx.closePath(); ctx.fill();
          // Stacked Textbooks on Left of Desk
          const books = [[W * 0.14, ly - 14 * sc, 86 * sc, 14 * sc, "#1e3a8a"], [W * 0.15, ly - 27 * sc, 78 * sc, 13 * sc, "#7f1d1d"], [W * 0.16, ly - 39 * sc, 70 * sc, 12 * sc, "#065f46"]];
          for (const [bx, by, bw, bh, bc] of books) {
            ctx.fillStyle = bc; ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = "rgba(254, 243, 199, 0.65)"; ctx.fillRect(bx + 4 * sc, by + 3 * sc, bw - 8 * sc, 2 * sc);
          }
          // Open Notebook under Lamp Light
          const nx = lx - 130 * sc, ny = ly - 4 * sc;
          ctx.fillStyle = "#fef3c7";
          ctx.beginPath(); ctx.moveTo(nx - 48 * sc, ny + 14 * sc); ctx.lineTo(nx - 40 * sc, ny - 10 * sc); ctx.lineTo(nx, ny - 6 * sc); ctx.lineTo(nx + 40 * sc, ny - 10 * sc); ctx.lineTo(nx + 48 * sc, ny + 14 * sc); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#92400e"; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(nx, ny - 6 * sc); ctx.lineTo(nx, ny + 14 * sc); ctx.stroke();
          // Pen Cup with Pencils
          const px0 = W * 0.28, py0 = ly - 34 * sc;
          ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.moveTo(px0 + 6 * sc, py0); ctx.lineTo(px0 + 2 * sc, py0 - 16 * sc);
          ctx.moveTo(px0 + 16 * sc, py0); ctx.lineTo(px0 + 22 * sc, py0 - 14 * sc); ctx.stroke();
          ctx.fillStyle = "#334155"; ctx.fillRect(px0, py0, 24 * sc, 34 * sc);
          ctx.restore();
          break;
        }
        case "sceneSummerBeach": {
          // Realistic Botanical Tropical Beach: Layered Sky, Sunlit Clouds, Shimmering Ocean Surf, Smooth Tapered Palm Trunks & Organic Multi-Blade Coastal Foliage (ZERO ovals!)
          const sc = Math.max(0.42, Math.min(1.25, minDim / 680));
          const horY = H * 0.55;
          ctx.save();
          // 1. Tropical Sky
          const sky = ctx.createLinearGradient(0, 0, 0, horY);
          sky.addColorStop(0, "#0b3b75"); sky.addColorStop(0.48, "#1971b8"); sky.addColorStop(0.84, "#5cb4e6"); sky.addColorStop(1, "#cdeeff");
          ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horY + 2);
          // Warm Sun + Halo
          const sunX = W * 0.65, sunY = H * 0.19;
          radialBloom(ctx, sunX, sunY, 175 * sc, "rgba(254, 249, 195, 0.34)");
          radialBloom(ctx, sunX, sunY, 58 * sc, "rgba(255, 255, 255, 0.72)");
          ctx.fillStyle = "#fffbeb"; ctx.beginPath(); ctx.arc(sunX, sunY, 18 * sc, 0, Math.PI * 2); ctx.fill();
          // Soft Wispy Horizon Clouds (blurred layered strokes instead of hard circles)
          for (let c = 0; c < 4; c++) {
            const cx = ((c * 0.28 + t * 0.007) % 1.25 - 0.12) * W;
            const cy = H * (0.16 + (c % 2) * 0.15);
            const cw = (74 + (c % 3) * 26) * sc;
            const cg = ctx.createRadialGradient(cx, cy, cw * 0.08, cx, cy, cw * 0.78);
            cg.addColorStop(0, "rgba(255, 255, 255, 0.76)");
            cg.addColorStop(0.55, "rgba(240, 249, 255, 0.38)");
            cg.addColorStop(1, "rgba(240, 249, 255, 0)");
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.ellipse(cx, cy, cw * 0.78, cw * 0.26, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(cx + cw * 0.28, cy - cw * 0.08, cw * 0.45, cw * 0.22, 0, 0, Math.PI * 2); ctx.fill();
          }
          // Distant Hazy Island
          ctx.fillStyle = "rgba(30, 96, 138, 0.40)";
          ctx.beginPath(); ctx.moveTo(W * 0.46, horY); ctx.quadraticCurveTo(W * 0.58, horY - 16 * sc, W * 0.70, horY); ctx.closePath(); ctx.fill();
          // 2. Turquoise Ocean
          const sea = ctx.createLinearGradient(0, horY, 0, H);
          sea.addColorStop(0, "#0369a1"); sea.addColorStop(0.32, "#0891b2"); sea.addColorStop(0.70, "#22d3ee"); sea.addColorStop(1, "#67e8f9");
          ctx.fillStyle = sea; ctx.fillRect(0, horY, W, H - horY);
          for (let s = 0; s < 24; s++) {
            const sy = horY + ((s + 0.5) / 24) * (H - horY) * 0.68;
            const spread = 15 * sc + (sy - horY) * 0.42;
            const sx = sunX + Math.sin(t * 2.3 + s * 1.9) * spread;
            const sw = (9 + (s % 4) * 7) * sc;
            ctx.fillStyle = `rgba(254, 249, 195, ${(0.20 + 0.34 * Math.abs(Math.sin(t * 3 + s))).toFixed(2)})`;
            ctx.fillRect(sx - sw * 0.5, sy, sw, 2 * sc);
          }
          // 3. Curved Beach Shoreline + Wet Sand + Rolling Surf Foam
          const surge = Math.sin(t * 1.35) * 12 * sc;
          ctx.fillStyle = "#b0804d";
          ctx.beginPath(); ctx.moveTo(0, H * 0.65); ctx.quadraticCurveTo(W * 0.36, H * 0.72, W * 0.72 + surge, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "rgba(255, 255, 255, 0.84)"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W * 0.14, H * 0.66); ctx.quadraticCurveTo(W * 0.40 + surge * 0.5, H * 0.73, W * 0.75 + surge, H + 4); ctx.stroke();
          ctx.strokeStyle = "rgba(224, 242, 254, 0.46)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(W * 0.24, H * 0.64); ctx.quadraticCurveTo(W * 0.50 + Math.sin(t * 1.35 + 1.2) * 9 * sc, H * 0.71, W * 0.86 + surge * 0.7, H); ctx.stroke();
          const sandGrad = ctx.createLinearGradient(0, H * 0.70, W * 0.58, H);
          sandGrad.addColorStop(0, "#e5be82"); sandGrad.addColorStop(1, "#c89658");
          ctx.fillStyle = sandGrad;
          ctx.beginPath(); ctx.moveTo(0, H * 0.70); ctx.quadraticCurveTo(W * 0.30, H * 0.76, W * 0.60, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          // 4. Smooth Continuously Tapered Coconut Palm Trees (NO blocky rectangles!)
          function drawBotanicalPalm(bx, by, height, lean, swayPhase) {
            const sway = Math.sin(t * 1.15 + swayPhase) * 8 * sc;
            const topX = bx + lean * height + sway, topY = by - height;
            const ctrlX = bx + lean * height * 0.36, ctrlY = by - height * 0.52;
            const ptsL = [], ptsR = [];
            for (let i = 0; i <= 14; i++) {
              const u = i / 14, inv = 1 - u;
              const px = inv * inv * bx + 2 * inv * u * ctrlX + u * u * topX;
              const py = inv * inv * by + 2 * inv * u * ctrlY + u * u * topY;
              const hw = (7.2 - u * 4.4) * sc;
              ptsL.push([px - hw, py]); ptsR.push([px + hw, py]);
            }
            const tg = ctx.createLinearGradient(bx - 10 * sc, by, topX + 10 * sc, topY);
            tg.addColorStop(0, "#4a2d18"); tg.addColorStop(0.55, "#6b4226"); tg.addColorStop(1, "#52321b");
            ctx.fillStyle = tg;
            ctx.beginPath();
            ctx.moveTo(ptsL[0][0], ptsL[0][1]);
            for (let i = 1; i < ptsL.length; i++) ctx.lineTo(ptsL[i][0], ptsL[i][1]);
            for (let i = ptsR.length - 1; i >= 0; i--) ctx.lineTo(ptsR[i][0], ptsR[i][1]);
            ctx.closePath(); ctx.fill();
            // Subtle curved bark texture rings
            ctx.strokeStyle = "rgba(32, 18, 8, 0.35)"; ctx.lineWidth = 1.1 * sc;
            for (let i = 2; i < ptsL.length - 1; i += 2) {
              ctx.beginPath(); ctx.moveTo(ptsL[i][0], ptsL[i][1]); ctx.lineTo(ptsR[i][0], ptsR[i][1]); ctx.stroke();
            }
            // Coconuts
            ctx.fillStyle = "#3f2716";
            ctx.beginPath(); ctx.arc(topX - 4 * sc, topY + 5 * sc, 4.6 * sc, 0, Math.PI * 2); ctx.arc(topX + 4 * sc, topY + 6 * sc, 4.6 * sc, 0, Math.PI * 2); ctx.fill();
            // 9 Arching Natural Feathered Palm Fronds
            const frondAngles = [-2.85, -2.42, -1.98, -1.55, -1.10, -0.62, -0.15, 0.32, 0.72];
            for (let f = 0; f < frondAngles.length; f++) {
              const ang = frondAngles[f] + Math.sin(t * 1.4 + swayPhase + f * 0.45) * 0.055;
              const flen = (58 + (f % 3) * 15) * sc;
              const ex = topX + Math.cos(ang) * flen, ey = topY + Math.sin(ang) * flen + flen * 0.30;
              const mx = (topX + ex) * 0.5, my = (topY + ey) * 0.5 - 15 * sc;
              ctx.strokeStyle = f % 2 === 0 ? "#14532d" : "#166534"; ctx.lineWidth = 2.1 * sc;
              ctx.beginPath(); ctx.moveTo(topX, topY); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
              for (let k = 1; k <= 12; k++) {
                const u = k / 13, inv = 1 - u;
                const lx = inv * inv * topX + 2 * inv * u * mx + u * u * ex;
                const ly = inv * inv * topY + 2 * inv * u * my + u * u * ey;
                const ll = (17 - Math.abs(k - 5.5) * 2.1) * sc;
                ctx.fillStyle = k % 3 === 0 ? "#22c55e" : (k % 2 === 0 ? "#15803d" : "#14532d");
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.quadraticCurveTo(lx + Math.cos(ang + 1.1) * ll * 0.5, ly + Math.abs(Math.sin(ang + 1.1)) * ll * 0.5, lx + Math.cos(ang + 1.35) * ll, ly + Math.abs(Math.sin(ang + 1.35)) * ll + 5 * sc);
                ctx.quadraticCurveTo(lx + Math.cos(ang + 1.55) * ll * 0.45, ly + Math.abs(Math.sin(ang + 1.55)) * ll * 0.45, lx, ly);
                ctx.fill();
              }
            }
          }
          drawBotanicalPalm(W * 0.13, H * 0.72, 168 * sc, 0.22, 0.2);
          drawBotanicalPalm(W * 0.23, H * 0.74, 128 * sc, 0.34, 1.8);
          // 5. Realistic Botanical Coastal Dune & Tropical Fern/Grass Foliage on Left (ZERO big ovals!)
          const duneG = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.80);
          duneG.addColorStop(0, "#0b311d"); duneG.addColorStop(1, "#072013");
          ctx.fillStyle = duneG;
          ctx.beginPath();
          ctx.moveTo(0, H * 0.76);
          ctx.lineTo(0, H * 0.62);
          ctx.quadraticCurveTo(W * 0.08, H * 0.59, W * 0.16, H * 0.64);
          ctx.quadraticCurveTo(W * 0.23, H * 0.67, W * 0.30, H * 0.75);
          ctx.quadraticCurveTo(W * 0.16, H * 0.78, 0, H * 0.76);
          ctx.closePath(); ctx.fill();
          // 170 Individual Pointed Curved Leaf Blades & Fern Sprigs in Layered Greens
          const bladeCols = ["#0a2e1a", "#114526", "#166534", "#1b7a3d", "#2c964c", "#47ad5c"];
          for (let b = 0; b < 170; b++) {
            const u = (b * 0.6180339) % 1;
            const bx = W * (0.0 + u * 0.29);
            const row = ((b * 37) % 100) / 100;
            const maxH = H * (0.61 + u * 0.12);
            const by = maxH + row * (H * 0.76 - maxH);
            const ang = -Math.PI * 0.5 + ((b % 11) - 5) * 0.14 + Math.sin(t * 1.4 + b * 0.3) * 0.04;
            const blen = (14 + (b % 5) * 4.8) * sc;
            const bw = (2.6 + (b % 3) * 1.1) * sc;
            const tx = bx + Math.cos(ang) * blen, ty = by + Math.sin(ang) * blen;
            const nx = -Math.sin(ang) * bw, ny = Math.cos(ang) * bw;
            const mx = (bx + tx) * 0.5, my = (by + ty) * 0.5;
            const shadeIdx = Math.min(bladeCols.length - 1, Math.floor((1 - row) * (bladeCols.length - 1) + (b % 2)));
            ctx.fillStyle = bladeCols[shadeIdx];
            ctx.beginPath();
            ctx.moveTo(bx, by);
            ctx.quadraticCurveTo(mx + nx, my + ny, tx, ty);
            ctx.quadraticCurveTo(mx - nx, my - ny, bx, by);
            ctx.fill();
          }
          // Natural Textured Coastal Stones along sand
          const stones = [[0.29,0.75,14,7],[0.34,0.77,10,5],[0.21,0.76,16,7]];
          for (const [rx, ry, rw, rh] of stones) {
            ctx.fillStyle = "#3b4252";
            ctx.beginPath();
            ctx.moveTo(W * rx - rw * sc, H * ry + rh * 0.4 * sc);
            ctx.lineTo(W * rx - rw * 0.6 * sc, H * ry - rh * 0.6 * sc);
            ctx.lineTo(W * rx + rw * 0.4 * sc, H * ry - rh * 0.5 * sc);
            ctx.lineTo(W * rx + rw * sc, H * ry + rh * 0.3 * sc);
            ctx.closePath(); ctx.fill();
          }
          // Soaring Seagulls
          ctx.strokeStyle = "rgba(255, 255, 255, 0.76)"; ctx.lineWidth = 1.5 * sc;
          for (let g = 0; g < 3; g++) {
            const gx = ((W * (0.42 + g * 0.12) + t * (15 + g * 4)) % (W * 0.85)) + W * 0.1;
            const gy = H * (0.23 + g * 0.06) + Math.sin(t * 2.2 + g) * 4 * sc;
            const flap = Math.sin(t * 6 + g * 2) * 3.5 * sc;
            ctx.beginPath(); ctx.moveTo(gx - 8 * sc, gy - flap); ctx.quadraticCurveTo(gx - 3.5 * sc, gy - 4.5 * sc, gx, gy); ctx.quadraticCurveTo(gx + 3.5 * sc, gy - 4.5 * sc, gx + 8 * sc, gy - flap); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneLighthouse": {
          // Upgraded Đèn Biển Đêm: Moonlit Ocean, Jagged Coastal Cliffs, Detailed Red-White Lighthouse with Sky-Only Sweeping Beam & Sailing Ship
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const horY = H * 0.65;
          ctx.save();
          // Glowing Crescent/Full Moon on Left Sky
          const moonX = W * 0.22, moonY = H * 0.22;
          radialBloom(ctx, moonX, moonY, 95 * sc, "rgba(186, 230, 253, 0.24)");
          ctx.fillStyle = "#e0f2fe"; ctx.beginPath(); ctx.arc(moonX, moonY, 22 * sc, 0, Math.PI * 2); ctx.fill();
          // Night Ocean + Moonlit Reflection Path
          const og = ctx.createLinearGradient(0, horY, 0, H);
          og.addColorStop(0, "#0b1930"); og.addColorStop(0.5, "#061022"); og.addColorStop(1, "#020612");
          ctx.fillStyle = og; ctx.fillRect(0, horY, W, H - horY);
          for (let w = 0; w < 18; w++) {
            const wy = horY + ((w + 0.4) / 18) * (H - horY);
            const mw = (16 + w * 2.6) * sc;
            ctx.fillStyle = `rgba(186, 230, 253, ${(0.24 - w * 0.008).toFixed(2)})`;
            ctx.fillRect(moonX - mw * 0.5 + Math.sin(t * 2.2 + w) * 8 * sc, wy, mw, 2 * sc);
          }
          // Distant Ship Silhouette with Mast & Cabin Lights Sailing Smoothly
          const shipX = ((t * 12) % (W * 0.52)) + W * 0.08, shipY = horY - 1 * sc;
          ctx.fillStyle = "#080d1a";
          ctx.beginPath(); ctx.moveTo(shipX - 38 * sc, shipY); ctx.lineTo(shipX + 38 * sc, shipY); ctx.lineTo(shipX + 28 * sc, shipY + 10 * sc); ctx.lineTo(shipX - 30 * sc, shipY + 10 * sc); ctx.closePath(); ctx.fill();
          ctx.fillRect(shipX - 15 * sc, shipY - 13 * sc, 26 * sc, 13 * sc);
          ctx.fillRect(shipX - 4 * sc, shipY - 25 * sc, 4 * sc, 12 * sc);
          if (Math.sin(t * 3.5) > -0.2) {
            radialBloom(ctx, shipX - 2 * sc, shipY - 27 * sc, 10 * sc, "rgba(248, 113, 113, 0.7)");
            ctx.fillStyle = "#fca5a5"; ctx.beginPath(); ctx.arc(shipX - 2 * sc, shipY - 27 * sc, 2.2 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = "#fef08a";
          for (let k = -9; k <= 7; k += 8) ctx.fillRect(shipX + k * sc, shipY - 8 * sc, 3.2 * sc, 3.2 * sc);
          // Jagged Multi-Layered Coastal Cliffs (Right) + White Crashing Wave Foam
          const lx = W * 0.80, baseY = H * 0.72;
          ctx.fillStyle = "#0f172a";
          ctx.beginPath();
          ctx.moveTo(W * 0.58, H); ctx.lineTo(W * 0.64, baseY + 18 * sc); ctx.lineTo(lx - 52 * sc, baseY - 6 * sc);
          ctx.lineTo(lx + 46 * sc, baseY - 4 * sc); ctx.lineTo(W * 0.96, baseY + 16 * sc); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#1e293b";
          ctx.beginPath();
          ctx.moveTo(W * 0.65, H); ctx.lineTo(lx - 44 * sc, baseY - 2 * sc); ctx.lineTo(lx - 10 * sc, baseY + 14 * sc); ctx.lineTo(lx - 26 * sc, H); ctx.closePath(); ctx.fill();
          // Crashing Sea Foam at Rock Base
          const foamS = Math.sin(t * 2.1) * 5 * sc;
          ctx.strokeStyle = "rgba(224, 242, 254, 0.55)"; ctx.lineWidth = 3 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W * 0.56, H - 10 * sc + foamS); ctx.quadraticCurveTo(W * 0.63, H - 18 * sc, W * 0.72, H - 8 * sc - foamS * 0.5); ctx.stroke();
          // Lighthouse Lantern Volumetric Beam (Sweeps ONLY in upper-left night sky, never dips into rocks!)
          const topY = baseY - 146 * sc;
          const beamAngle = -Math.PI * 0.84 + Math.sin(t * 0.68) * 0.16;
          const beamLen = W * 0.82;
          const bgBeam = ctx.createLinearGradient(lx, topY, lx + Math.cos(beamAngle) * beamLen, topY + Math.sin(beamAngle) * beamLen);
          bgBeam.addColorStop(0, "rgba(254, 240, 138, 0.56)"); bgBeam.addColorStop(0.45, "rgba(250, 204, 21, 0.16)"); bgBeam.addColorStop(1, "rgba(250, 204, 21, 0)");
          ctx.fillStyle = bgBeam;
          ctx.beginPath(); ctx.moveTo(lx, topY);
          ctx.lineTo(lx + Math.cos(beamAngle - 0.12) * beamLen, topY + Math.sin(beamAngle - 0.12) * beamLen);
          ctx.lineTo(lx + Math.cos(beamAngle + 0.12) * beamLen, topY + Math.sin(beamAngle + 0.12) * beamLen);
          ctx.closePath(); ctx.fill();
          // Detailed Red-and-White Striped Lighthouse Tower with 3D Cylindrical Shading
          for (let s = 0; s < 5; s++) {
            const y0 = baseY - (s / 5) * 132 * sc, y1 = baseY - ((s + 1) / 5) * 132 * sc;
            const w0 = (26 - s * 2.2) * sc, w1 = (26 - (s + 1) * 2.2) * sc;
            const tg = ctx.createLinearGradient(lx - w0, 0, lx + w0, 0);
            if (s % 2 === 0) { tg.addColorStop(0, "#f8fafc"); tg.addColorStop(0.65, "#cbd5e1"); tg.addColorStop(1, "#64748b"); }
            else { tg.addColorStop(0, "#ef4444"); tg.addColorStop(0.65, "#b91c1c"); tg.addColorStop(1, "#7f1d1d"); }
            ctx.fillStyle = tg;
            ctx.beginPath(); ctx.moveTo(lx - w0, y0); ctx.lineTo(lx + w0, y0); ctx.lineTo(lx + w1, y1); ctx.lineTo(lx - w1, y1); ctx.closePath(); ctx.fill();
          }
          // Warm Lit Lighthouse Windows + Balcony Gallery
          ctx.fillStyle = "#fde047"; ctx.fillRect(lx - 3.5 * sc, baseY - 46 * sc, 7 * sc, 11 * sc); ctx.fillRect(lx - 3 * sc, baseY - 94 * sc, 6 * sc, 10 * sc);
          ctx.fillStyle = "#1e293b"; ctx.fillRect(lx - 19 * sc, topY + 6 * sc, 38 * sc, 6 * sc);
          // Lantern Room + Glowing Fresnel Lens + Red Dome Roof
          radialBloom(ctx, lx, topY - 2 * sc, 62 * sc, "rgba(254, 240, 138, 0.65)");
          ctx.fillStyle = "#fef9c3"; ctx.fillRect(lx - 11 * sc, topY - 14 * sc, 22 * sc, 20 * sc);
          ctx.fillStyle = "#991b1b"; ctx.beginPath(); ctx.moveTo(lx - 16 * sc, topY - 14 * sc); ctx.lineTo(lx, topY - 30 * sc); ctx.lineTo(lx + 16 * sc, topY - 14 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneAutumnPark": {
          // Painterly Autumn Park: Stone Wall, Slatted Wooden Bench & Realistic Branching Maple Tree with 260+ Individual Pointed Maple Leaves (ZERO ovals!)
          const sc = Math.max(0.42, Math.min(1.25, minDim / 680));
          const groundY = H * 0.78;
          ctx.save();
          radialBloom(ctx, W * 0.62, H * 0.42, 260 * sc, "rgba(251, 146, 60, 0.22)");
          // Low Stone Park Wall
          ctx.fillStyle = "#261712"; ctx.fillRect(0, groundY - 46 * sc, W, 46 * sc);
          ctx.fillStyle = "#3b2319"; ctx.fillRect(0, groundY - 50 * sc, W, 6 * sc);
          ctx.strokeStyle = "rgba(180, 120, 80, 0.14)"; ctx.lineWidth = 1;
          for (let sx = 0; sx < W; sx += 44 * sc) { ctx.beginPath(); ctx.moveTo(sx, groundY - 44 * sc); ctx.lineTo(sx, groundY); ctx.stroke(); }
          // Park Walkway + Fallen Leaves Carpet
          const gg = ctx.createLinearGradient(0, groundY, 0, H);
          gg.addColorStop(0, "#3b1c0e"); gg.addColorStop(1, "#1a0b05");
          ctx.fillStyle = gg; ctx.fillRect(0, groundY, W, H - groundY);
          const leafCols = ["#991b1b", "#dc2626", "#ea580c", "#d97706", "#f59e0b"];
          for (let i = 0; i < 46; i++) {
            const fx = ((i * 0.618033) % 1) * W, fy = groundY + 6 * sc + ((i * 37) % 100) * 0.01 * (H - groundY - 8 * sc);
            const ls = (4.2 + (i % 4) * 1.4) * sc;
            ctx.fillStyle = leafCols[i % leafCols.length];
            ctx.beginPath(); ctx.moveTo(fx - ls, fy); ctx.lineTo(fx, fy - ls * 0.45); ctx.lineTo(fx + ls, fy); ctx.lineTo(fx, fy + ls * 0.45); ctx.closePath(); ctx.fill();
          }
          // Detailed Wooden Slatted Park Bench
          const bx = W * 0.50, by = groundY + 4 * sc;
          ctx.fillStyle = "rgba(0,0,0,0.38)"; ctx.beginPath(); ctx.ellipse(bx, by + 6 * sc, 72 * sc, 7 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#1c1917";
          ctx.fillRect(bx - 56 * sc, by - 24 * sc, 6 * sc, 30 * sc); ctx.fillRect(bx + 50 * sc, by - 24 * sc, 6 * sc, 30 * sc);
          ctx.fillRect(bx - 54 * sc, by - 52 * sc, 5 * sc, 30 * sc); ctx.fillRect(bx + 49 * sc, by - 52 * sc, 5 * sc, 30 * sc);
          const slatCols = ["#b45309", "#c2410c", "#9a3412"];
          for (let s = 0; s < 3; s++) { ctx.fillStyle = slatCols[s]; ctx.fillRect(bx - 64 * sc, by - 50 * sc + s * 10 * sc, 128 * sc, 7 * sc); }
          ctx.fillStyle = "#d97706"; ctx.fillRect(bx - 68 * sc, by - 19 * sc, 136 * sc, 8 * sc);
          // Realistic Gnarled Autumn Maple Tree Trunk + Forked Branches
          const tx = W * 0.77;
          ctx.fillStyle = "#21120b";
          ctx.beginPath();
          ctx.moveTo(tx - 24 * sc, groundY + 8 * sc);
          ctx.quadraticCurveTo(tx - 15 * sc, groundY - 75 * sc, tx - 11 * sc, groundY - 148 * sc);
          ctx.lineTo(tx + 11 * sc, groundY - 148 * sc);
          ctx.quadraticCurveTo(tx + 17 * sc, groundY - 75 * sc, tx + 28 * sc, groundY + 8 * sc);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#2c1810"; ctx.lineCap = "round";
          const limbs = [
            [-6, -135, -76, -192, 8.5], [-4, -142, -34, -222, 6.8],
            [4, -140, 38, -220, 7.0], [8, -132, 80, -184, 7.5],
            [-42, -168, -98, -172, 4.2], [40, -165, 96, -158, 4.2],
            [-18, -184, -56, -238, 3.6], [22, -184, 62, -236, 3.6]
          ];
          for (const [x1, y1, x2, y2, lw] of limbs) {
            ctx.lineWidth = lw * sc;
            ctx.beginPath(); ctx.moveTo(tx + x1 * sc, groundY + y1 * sc); ctx.quadraticCurveTo(tx + (x1 + x2) * 0.45 * sc, groundY + (y1 + y2) * 0.52 * sc, tx + x2 * sc, groundY + y2 * sc); ctx.stroke();
          }
          // 280 Individual Pointed 5-Lobe / Diamond Maple Leaves Clustered Organically Around Branches (ZERO big ovals!)
          const canopyPal = ["#5c1111", "#7f1d1d", "#991b1b", "#b91c1c", "#c2410c", "#ea580c", "#d97706", "#f59e0b", "#fbbf24"];
          const branchHubs = [
            [0, -212, 68, 42], [-66, -190, 56, 38], [68, -186, 56, 38],
            [-36, -232, 48, 34], [40, -230, 48, 34], [-88, -166, 38, 28], [86, -162, 38, 28]
          ];
          const sway = Math.sin(t * 0.85) * 3 * sc;
          for (let i = 0; i < 280; i++) {
            const hub = branchHubs[i % branchHubs.length];
            const ang = i * 2.39996;
            const frac = Math.sqrt(((i * 19) % 100) / 100);
            const lx = tx + (hub[0] + Math.cos(ang) * hub[2] * frac) * sc + sway * (0.4 + (i % 3) * 0.25);
            const ly = groundY + (hub[1] + Math.sin(ang) * hub[3] * frac) * sc;
            const sz = (5.5 + (i % 5) * 1.45) * sc;
            const rot = (i * 0.73) + Math.sin(t * 1.3 + i * 0.2) * 0.08;
            // Top leaves catch warm golden sunlight, lower leaves sit in deep crimson shadow
            const normY = Math.max(0, Math.min(0.99, (groundY - 128 * sc - ly) / (145 * sc)));
            const colIdx = Math.min(canopyPal.length - 1, Math.max(0, Math.floor(normY * canopyPal.length + ((i % 3) - 1) * 0.5)));
            ctx.fillStyle = canopyPal[colIdx];
            ctx.save(); ctx.translate(lx, ly); ctx.rotate(rot);
            ctx.beginPath();
            ctx.moveTo(0, -sz * 1.15);
            ctx.lineTo(sz * 0.36, -sz * 0.32);
            ctx.lineTo(sz * 1.05, -sz * 0.25);
            ctx.lineTo(sz * 0.44, sz * 0.22);
            ctx.lineTo(sz * 0.62, sz * 0.92);
            ctx.lineTo(0, sz * 0.52);
            ctx.lineTo(-sz * 0.62, sz * 0.92);
            ctx.lineTo(-sz * 0.44, sz * 0.22);
            ctx.lineTo(-sz * 1.05, -sz * 0.25);
            ctx.lineTo(-sz * 0.36, -sz * 0.32);
            ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
          break;
        }
        case "sceneHalloween": {
          // Rich Halloween Night Scene (NO lightning): Harvest Blood Moon, Haunted Castle, Spooky Tree + Spider Web, Glowing Carved Pumpkins, Ghost, Bats & Flying Witch
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const groundY = H * 0.80;
          ctx.save();
          // Huge Glowing Harvest Orange Moon
          const mx = W * 0.72, my = H * 0.28, mr = 64 * sc;
          radialBloom(ctx, mx, my, mr * 2.8, "rgba(249, 115, 22, 0.28)");
          const mg = ctx.createRadialGradient(mx - mr * 0.2, my - mr * 0.2, mr * 0.1, mx, my, mr);
          mg.addColorStop(0, "#fef08a"); mg.addColorStop(0.55, "#fb923c"); mg.addColorStop(1, "#c2410c");
          ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Witch on Broomstick Gliding Across the Moon!
          const wx = mx + Math.sin(t * 0.65) * 120 * sc, wy = my - 10 * sc + Math.cos(t * 1.1) * 14 * sc;
          ctx.fillStyle = "#09040f";
          ctx.beginPath(); ctx.moveTo(wx - 28 * sc, wy + 5 * sc); ctx.lineTo(wx + 24 * sc, wy - 2 * sc); ctx.lineTo(wx + 26 * sc, wy + 2 * sc); ctx.lineTo(wx - 28 * sc, wy + 8 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 26 * sc, wy + 6 * sc); ctx.lineTo(wx - 38 * sc, wy + 1 * sc); ctx.lineTo(wx - 36 * sc, wy + 12 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 6 * sc, wy + 2 * sc); ctx.lineTo(wx + 4 * sc, wy - 14 * sc); ctx.lineTo(wx + 10 * sc, wy + 1 * sc); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(wx - 4 * sc, wy - 13 * sc); ctx.lineTo(wx + 12 * sc, wy - 13 * sc); ctx.lineTo(wx + 5 * sc, wy - 27 * sc); ctx.closePath(); ctx.fill();
          // Distant Spooky Hill & Haunted Castle Silhouette
          ctx.fillStyle = "#0b0614";
          ctx.beginPath(); ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.25, groundY - 30 * sc, W * 0.52, groundY); ctx.quadraticCurveTo(W * 0.78, groundY - 40 * sc, W, groundY - 12 * sc); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          const cx = W * 0.84, cy = groundY - 26 * sc;
          ctx.fillRect(cx - 34 * sc, cy - 58 * sc, 68 * sc, 62 * sc);
          ctx.fillRect(cx - 48 * sc, cy - 84 * sc, 20 * sc, 88 * sc);
          ctx.fillRect(cx + 28 * sc, cy - 92 * sc, 22 * sc, 96 * sc);
          ctx.beginPath(); ctx.moveTo(cx - 52 * sc, cy - 84 * sc); ctx.lineTo(cx - 38 * sc, cy - 116 * sc); ctx.lineTo(cx - 24 * sc, cy - 84 * sc); ctx.fill();
          ctx.beginPath(); ctx.moveTo(cx + 24 * sc, cy - 92 * sc); ctx.lineTo(cx + 39 * sc, cy - 128 * sc); ctx.lineTo(cx + 54 * sc, cy - 92 * sc); ctx.fill();
          ctx.fillStyle = "#facc15"; ctx.fillRect(cx - 42 * sc, cy - 68 * sc, 6 * sc, 10 * sc); ctx.fillRect(cx + 36 * sc, cy - 72 * sc, 6 * sc, 10 * sc); ctx.fillRect(cx - 6 * sc, cy - 38 * sc, 12 * sc, 16 * sc);
          // Hanging Spider Web + Bobbing Spider on Top-Left
          ctx.strokeStyle = "rgba(226, 232, 240, 0.22)"; ctx.lineWidth = 1.1;
          for (let a = 0; a <= 5; a++) { const ang = (a / 5) * Math.PI * 0.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * 125 * sc, Math.sin(ang) * 125 * sc); ctx.stroke(); }
          for (let r = 28; r <= 112; r += 28) { ctx.beginPath(); ctx.arc(0, 0, r * sc, 0, Math.PI * 0.5); ctx.stroke(); }
          const spY = 74 * sc + Math.sin(t * 2.1) * 16 * sc, spX = 86 * sc;
          ctx.strokeStyle = "rgba(226,232,240,0.4)"; ctx.beginPath(); ctx.moveTo(spX, 0); ctx.lineTo(spX, spY); ctx.stroke();
          ctx.fillStyle = "#09040f"; ctx.beginPath(); ctx.arc(spX, spY, 7 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#1e1b4b"; ctx.lineWidth = 1.6 * sc;
          for (let l = -1; l <= 1; l += 2) for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(spX, spY); ctx.lineTo(spX + l * 14 * sc, spY + k * 7 * sc); ctx.stroke(); }
          // Friendly Spooky Translucent Floating Ghost
          const gx = W * 0.22 + Math.sin(t * 0.9) * 24 * sc, gy = H * 0.44 + Math.cos(t * 1.5) * 14 * sc;
          ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
          ctx.beginPath(); ctx.arc(gx, gy, 18 * sc, Math.PI, 0); ctx.lineTo(gx + 18 * sc, gy + 28 * sc); ctx.quadraticCurveTo(gx + 9 * sc, gy + 20 * sc, gx, gy + 28 * sc); ctx.quadraticCurveTo(gx - 9 * sc, gy + 20 * sc, gx - 18 * sc, gy + 28 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#09040f"; ctx.beginPath(); ctx.arc(gx - 6 * sc, gy - 2 * sc, 2.8 * sc, 0, Math.PI * 2); ctx.arc(gx + 6 * sc, gy - 2 * sc, 2.8 * sc, 0, Math.PI * 2); ctx.fill();
          // 3 Glowing Carved Jack-o'-Lantern Pumpkins in Foreground
          function drawPumpkin(px, py, pr) {
            const flicker = 0.78 + 0.22 * Math.sin(t * 9 + px);
            radialBloom(ctx, px, py, pr * 2.2, `rgba(251, 146, 60, ${(0.24 * flicker).toFixed(2)})`);
            ctx.fillStyle = "#166534"; ctx.fillRect(px - pr * 0.14, py - pr * 1.12, pr * 0.28, pr * 0.34);
            ctx.fillStyle = "#c2410c"; ctx.beginPath(); ctx.ellipse(px - pr * 0.42, py, pr * 0.56, pr * 0.82, 0, 0, Math.PI * 2); ctx.ellipse(px + pr * 0.42, py, pr * 0.56, pr * 0.82, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#ea580c"; ctx.beginPath(); ctx.ellipse(px, py, pr * 0.62, pr * 0.86, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = `rgba(254, 240, 138, ${flicker.toFixed(2)})`;
            ctx.beginPath(); ctx.moveTo(px - pr * 0.42, py - pr * 0.12); ctx.lineTo(px - pr * 0.18, py - pr * 0.36); ctx.lineTo(px - pr * 0.08, py - pr * 0.12); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(px + pr * 0.42, py - pr * 0.12); ctx.lineTo(px + pr * 0.18, py - pr * 0.36); ctx.lineTo(px + pr * 0.08, py - pr * 0.12); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(px - pr * 0.44, py + pr * 0.16); ctx.lineTo(px - pr * 0.22, py + pr * 0.36); ctx.lineTo(px, py + pr * 0.22); ctx.lineTo(px + pr * 0.22, py + pr * 0.36); ctx.lineTo(px + pr * 0.44, py + pr * 0.16); ctx.lineTo(px + pr * 0.24, py + pr * 0.48); ctx.lineTo(px - pr * 0.24, py + pr * 0.48); ctx.closePath(); ctx.fill();
          }
          drawPumpkin(W * 0.64, groundY + 12 * sc, 28 * sc);
          drawPumpkin(W * 0.74, groundY + 18 * sc, 20 * sc);
          drawPumpkin(W * 0.16, groundY + 16 * sc, 22 * sc);
          // Swooping Bats
          ctx.fillStyle = "#09040f";
          for (let b = 0; b < 5; b++) {
            const bx = ((W * (0.35 + b * 0.11) + t * (26 + b * 5)) % (W + 40)) - 20;
            const by = H * (0.20 + (b % 3) * 0.09) + Math.sin(t * 3 + b) * 10 * sc;
            const wing = Math.sin(t * 10 + b * 2) * 6 * sc;
            ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx - 8 * sc, by - 8 * sc + wing, bx - 14 * sc, by + wing); ctx.lineTo(bx - 5 * sc, by + 3 * sc); ctx.lineTo(bx, by + 1 * sc); ctx.lineTo(bx + 5 * sc, by + 3 * sc); ctx.lineTo(bx + 14 * sc, by + wing); ctx.quadraticCurveTo(bx + 8 * sc, by - 8 * sc + wing, bx, by); ctx.fill();
          }
          ctx.restore();
          break;
        }
        case "sceneRainyCafe": {
          // Cozy Rainy Night Cafe: Striped Warm Awning, Hanging Pendant Lamp, City Bokeh Outside, Wooden Counter & 2 Steaming Hot Coffee Cups
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const deskY = H * 0.78;
          ctx.save();
          // Out-of-focus Warm City Street Bokeh Lights Through Rainy Window
          const bokehs = [[0.14,0.44,24,"rgba(251,191,36,0.18)"],[0.24,0.52,18,"rgba(248,113,113,0.16)"],[0.36,0.46,28,"rgba(56,189,248,0.14)"],[0.54,0.48,22,"rgba(251,146,60,0.18)"],[0.86,0.45,26,"rgba(253,224,71,0.16)"]];
          for (const [bx, by, br, col] of bokehs) {
            radialBloom(ctx, W * bx, H * by, br * 2.2 * sc, col);
          }
          // Striped Cafe Awning Along Top Edge
          const awH = 38 * sc, stripes = 14, sw = W / stripes;
          for (let i = 0; i < stripes; i++) {
            ctx.fillStyle = i % 2 === 0 ? "#451a03" : "#78350f";
            ctx.fillRect(i * sw, 0, sw + 1, awH);
            ctx.beginPath(); ctx.arc((i + 0.5) * sw, awH, sw * 0.5, 0, Math.PI); ctx.fill();
          }
          // Warm Hanging Cafe Pendant Lamp (Right)
          const lampX = W * 0.78, lampY = H * 0.26;
          ctx.strokeStyle = "#292524"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.moveTo(lampX, awH); ctx.lineTo(lampX, lampY); ctx.stroke();
          // Warm Light Cone Shining Down on Coffee Cups
          const cone = ctx.createRadialGradient(lampX, lampY + 18 * sc, 10 * sc, lampX, deskY, 220 * sc);
          cone.addColorStop(0, "rgba(254, 240, 138, 0.36)"); cone.addColorStop(0.55, "rgba(245, 158, 11, 0.12)"); cone.addColorStop(1, "rgba(245, 158, 11, 0)");
          ctx.fillStyle = cone;
          ctx.beginPath(); ctx.moveTo(lampX - 18 * sc, lampY + 10 * sc); ctx.lineTo(lampX + 18 * sc, lampY + 10 * sc); ctx.lineTo(lampX + 145 * sc, deskY + 20 * sc); ctx.lineTo(lampX - 145 * sc, deskY + 20 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#1c1917"; ctx.beginPath(); ctx.moveTo(lampX - 28 * sc, lampY + 12 * sc); ctx.quadraticCurveTo(lampX, lampY - 14 * sc, lampX + 28 * sc, lampY + 12 * sc); ctx.closePath(); ctx.fill();
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(lampX, lampY + 12 * sc, 7 * sc, 0, Math.PI); ctx.fill();
          // Warm Wooden Cafe Counter Table
          const wood = ctx.createLinearGradient(0, deskY, 0, H);
          wood.addColorStop(0, "#451a03"); wood.addColorStop(0.25, "#2d1204"); wood.addColorStop(1, "#180a02");
          ctx.fillStyle = wood; ctx.fillRect(0, deskY, W, H - deskY);
          ctx.fillStyle = "rgba(251, 191, 36, 0.20)"; ctx.fillRect(0, deskY, W, 2.5 * sc);
          // Prominent Steaming Ceramic Coffee Cup #1 (Main Hero Cup on Right) + Cup #2 (Smaller Espresso Cup beside it)
          function drawCoffeeCup(cx, cy, r) {
            // Saucer
            ctx.fillStyle = "#e7e5e4"; ctx.beginPath(); ctx.ellipse(cx, cy + 4 * sc, r * 1.45, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();
            // Handle
            ctx.strokeStyle = "#f5f5f4"; ctx.lineWidth = 4.2 * sc;
            ctx.beginPath(); ctx.arc(cx + r * 0.92, cy - r * 0.56, r * 0.38, -Math.PI * 0.45, Math.PI * 0.48); ctx.stroke();
            // Cup Body
            const cg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy);
            cg.addColorStop(0, "#fafaf9"); cg.addColorStop(0.7, "#d6d3d1"); cg.addColorStop(1, "#a8a29e");
            ctx.fillStyle = cg;
            ctx.beginPath(); ctx.moveTo(cx - r, cy - r * 1.05); ctx.lineTo(cx + r, cy - r * 1.05); ctx.quadraticCurveTo(cx + r * 0.85, cy + 4 * sc, cx, cy + 4 * sc); ctx.quadraticCurveTo(cx - r * 0.85, cy + 4 * sc, cx - r, cy - r * 1.05); ctx.closePath(); ctx.fill();
            // Rich Espresso Top Rim
            ctx.fillStyle = "#451a03"; ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.05, r * 0.96, r * 0.24, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#d97706"; ctx.beginPath(); ctx.ellipse(cx, cy - r * 1.05, r * 0.52, r * 0.12, 0, 0, Math.PI * 2); ctx.fill();
            // Animated Rising Steam Curls!
            for (let s = 0; s < 3; s++) {
              const p = (t * 0.45 + s * 0.33) % 1;
              const sx = cx + (s - 1) * r * 0.42 + Math.sin(t * 2.2 + s * 2) * 8 * sc;
              const sy = cy - r * 1.25 - p * 68 * sc;
              ctx.strokeStyle = `rgba(255, 251, 235, ${((1 - p) * 0.48).toFixed(2)})`;
              ctx.lineWidth = (2.2 + p * 2.4) * sc; ctx.lineCap = "round";
              ctx.beginPath(); ctx.moveTo(sx, sy + 14 * sc); ctx.quadraticCurveTo(sx + 8 * sc, sy + 6 * sc, sx - 4 * sc, sy - 6 * sc); ctx.stroke();
            }
          }
          drawCoffeeCup(W * 0.76, deskY + 4 * sc, 28 * sc);
          drawCoffeeCup(W * 0.86, deskY + 8 * sc, 19 * sc);
          ctx.restore();
          break;
        }
        case "sceneGamingRgb": {
          // Rich Neon Gaming RGB Scene: Ambient RGB Wall Lightbar, Detailed Gamepad Controller, Gaming Headset, Mechanical Keys & Floating Symbols
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Sweeping Dual RGB Backlight Glow
          const hueShift = (t * 36) % 360;
          radialBloom(ctx, W * 0.22, H * 0.32, 240 * sc, `hsla(${hueShift}, 92%, 58%, 0.18)`);
          radialBloom(ctx, W * 0.78, H * 0.52, 260 * sc, `hsla(${(hueShift + 140) % 360}, 92%, 58%, 0.20)`);
          // Neon Circuit Grid Traces on Background
          ctx.strokeStyle = "rgba(56, 189, 248, 0.14)"; ctx.lineWidth = 1.4 * sc;
          for (let i = 0; i < 6; i++) {
            const y = H * (0.15 + i * 0.14);
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W * 0.18, y); ctx.lineTo(W * 0.24, y + 18 * sc); ctx.lineTo(W * 0.42, y + 18 * sc); ctx.stroke();
          }
          // Hero Neon Gamepad Controller (Right-Center)
          const gx = W * 0.76, gy = H * 0.50 + Math.sin(t * 1.6) * 6 * sc;
          ctx.save(); ctx.translate(gx, gy); ctx.rotate(-0.08);
          ctx.fillStyle = "rgba(15, 23, 42, 0.88)"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath();
          ctx.moveTo(-64 * sc, -26 * sc); ctx.lineTo(64 * sc, -26 * sc);
          ctx.quadraticCurveTo(96 * sc, -24 * sc, 102 * sc, 34 * sc);
          ctx.quadraticCurveTo(100 * sc, 62 * sc, 76 * sc, 56 * sc);
          ctx.lineTo(44 * sc, 24 * sc); ctx.lineTo(-44 * sc, 24 * sc);
          ctx.lineTo(-76 * sc, 56 * sc); ctx.quadraticCurveTo(-100 * sc, 62 * sc, -102 * sc, 34 * sc);
          ctx.quadraticCurveTo(-96 * sc, -24 * sc, -64 * sc, -26 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          // RGB Touchpad Bar
          ctx.fillStyle = `hsla(${(hueShift + 180) % 360}, 95%, 62%, 0.85)`; ctx.fillRect(-26 * sc, -20 * sc, 52 * sc, 16 * sc);
          // D-Pad (Left)
          ctx.fillStyle = "#e2e8f0"; ctx.fillRect(-62 * sc, -4 * sc, 24 * sc, 7 * sc); ctx.fillRect(-53.5 * sc, -12.5 * sc, 7 * sc, 24 * sc);
          // Dual Analog Sticks
          ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(-28 * sc, 14 * sc, 11 * sc, 0, Math.PI * 2); ctx.arc(28 * sc, 14 * sc, 11 * sc, 0, Math.PI * 2); ctx.stroke();
          // 4 Glowing Colored Action Buttons (Triangle, Circle, Cross, Square)
          const btns = [[54,-12,"#22c55e"],[66,0,"#ef4444"],[54,12,"#38bdf8"],[42,0,"#ec4899"]];
          for (const [bx, by, col] of btns) {
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bx * sc, by * sc, 4.6 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          // Neon Gaming Headset Silhouette (Top-Left)
          const hx = W * 0.20, hy = H * 0.34 + Math.cos(t * 1.4) * 5 * sc;
          ctx.strokeStyle = "#ec4899"; ctx.lineWidth = 3.2 * sc;
          ctx.beginPath(); ctx.arc(hx, hy, 34 * sc, Math.PI, 0); ctx.stroke();
          ctx.fillStyle = "#1e1b4b"; ctx.strokeStyle = "#a855f7"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(hx - 42 * sc, hy - 4 * sc, 16 * sc, 30 * sc, 6 * sc) : ctx.rect(hx - 42 * sc, hy - 4 * sc, 16 * sc, 30 * sc); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(hx + 26 * sc, hy - 4 * sc, 16 * sc, 30 * sc, 6 * sc) : ctx.rect(hx + 26 * sc, hy - 4 * sc, 16 * sc, 30 * sc); ctx.fill(); ctx.stroke();
          // Floating Neon Geometric Gaming Symbols (△ ○ × □)
          const syms = [
            { x: 0.14, y: 0.70, k: 0, c: "#22c55e" }, { x: 0.32, y: 0.22, k: 1, c: "#ef4444" },
            { x: 0.56, y: 0.24, k: 2, c: "#38bdf8" }, { x: 0.62, y: 0.78, k: 3, c: "#ec4899" },
            { x: 0.88, y: 0.22, k: 0, c: "#a855f7" }, { x: 0.88, y: 0.80, k: 1, c: "#facc15" }
          ];
          for (let i = 0; i < syms.length; i++) {
            const s = syms[i], sx = W * s.x, sy = H * s.y + Math.sin(t * 1.8 + i) * 9 * sc, r = 11 * sc;
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 0.4 + i);
            ctx.strokeStyle = s.c; ctx.lineWidth = 2.2 * sc;
            if (s.k === 0) { ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.8); ctx.lineTo(-r, r * 0.8); ctx.closePath(); ctx.stroke(); }
            else if (s.k === 1) { ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.stroke(); }
            else if (s.k === 2) { ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.7); ctx.lineTo(r * 0.7, r * 0.7); ctx.moveTo(r * 0.7, -r * 0.7); ctx.lineTo(-r * 0.7, r * 0.7); ctx.stroke(); }
            else { ctx.strokeRect(-r * 0.75, -r * 0.75, r * 1.5, r * 1.5); }
            ctx.restore();
          }
          // Glowing RGB Desk Strip along Bottom
          const rgbBar = ctx.createLinearGradient(0, H, W, H);
          rgbBar.addColorStop(0, `hsla(${hueShift}, 95%, 60%, 0.85)`);
          rgbBar.addColorStop(0.5, `hsla(${(hueShift + 120) % 360}, 95%, 60%, 0.85)`);
          rgbBar.addColorStop(1, `hsla(${(hueShift + 240) % 360}, 95%, 60%, 0.85)`);
          ctx.fillStyle = rgbBar; ctx.fillRect(0, H - 4 * sc, W, 4 * sc);
          ctx.restore();
          break;
        }
        case "sceneMidAutumn": {
          // Mid-Autumn Festival: Huge Golden Full Moon, Glowing Star Lantern (Đèn Ông Sao), Red Silk Lanterns & Floating Sky Lanterns
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Golden Full Moon
          const mx = W * 0.76, my = H * 0.28, mr = 66 * sc;
          radialBloom(ctx, mx, my, mr * 2.8, "rgba(250, 204, 21, 0.28)");
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Glowing Hanging Star Lantern (Đèn Ông Sao) on Right-Lower
          const sx = W * 0.82 + Math.sin(t * 1.3) * 6 * sc, sy = H * 0.62;
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, sy - 34 * sc); ctx.stroke();
          radialBloom(ctx, sx, sy, 62 * sc, "rgba(239, 68, 68, 0.34)");
          ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 === 0 ? 34 * sc : 14 * sc;
            i === 0 ? ctx.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Hanging Red-Gold Silk Lanterns on Top-Left
          const lants = [[0.14, 0.24, 20], [0.24, 0.32, 16]];
          for (let i = 0; i < lants.length; i++) {
            const lx = W * lants[i][0] + Math.sin(t * 1.4 + i) * 5 * sc, ly = H * lants[i][1], lr = lants[i][2] * sc;
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, ly - lr); ctx.stroke();
            radialBloom(ctx, lx, ly, lr * 2.4, "rgba(249, 115, 22, 0.32)");
            ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.ellipse(lx, ly, lr * 0.85, lr, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#facc15"; ctx.fillRect(lx - lr * 0.35, ly - lr - 3 * sc, lr * 0.7, 5 * sc); ctx.fillRect(lx - lr * 0.35, ly + lr - 2 * sc, lr * 0.7, 5 * sc);
          }
          // Rising Warm Floating Sky Lanterns (Đèn Trời)
          for (let k = 0; k < 10; k++) {
            const life = (t * (0.04 + (k % 3) * 0.015) + k * 0.11) % 1;
            const kx = ((k * 0.17 + 0.08) % 0.88) * W + Math.sin(t * 1.1 + k) * 14 * sc;
            const ky = H * (1.05 - life * 1.15);
            const kr = (6 + (k % 3) * 3) * sc;
            radialBloom(ctx, kx, ky, kr * 2.8, "rgba(251, 146, 60, 0.28)");
            ctx.fillStyle = "#fb923c"; ctx.fillRect(kx - kr * 0.65, ky - kr, kr * 1.3, kr * 1.6);
            ctx.fillStyle = "#fef08a"; ctx.fillRect(kx - kr * 0.35, ky + kr * 0.1, kr * 0.7, kr * 0.5);
          }
          ctx.restore();
          break;
        }
        case "sceneSpringTet": {
          // Merged Xuân & Tết Việt: Golden Hoa Mai + Pink Hoa Đào Blossoms + Swaying Red Lanterns + Festive Sparkles
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Sweeping Branches from Top-Right (Mai) & Top-Left (Đào)
          ctx.strokeStyle = "rgba(161, 98, 45, 0.75)"; ctx.lineWidth = 4 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.08); ctx.bezierCurveTo(W * 0.82, H * 0.14, W * 0.72, H * 0.28, W * 0.58, H * 0.24); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(0, H * 0.10); ctx.bezierCurveTo(W * 0.16, H * 0.16, W * 0.24, H * 0.28, W * 0.34, H * 0.24); ctx.stroke();
          // Golden 5-Petal Hoa Mai on Right
          for (let i = 0; i < 7; i++) {
            const fx = W * (0.92 - i * 0.05) + Math.sin(t * 1.4 + i) * 3 * sc, fy = H * (0.12 + (i % 3) * 0.06);
            const r = (12 + (i % 3) * 2) * sc;
            radialBloom(ctx, fx, fy, r * 2.2, "rgba(250, 204, 21, 0.22)");
            ctx.fillStyle = "#facc15";
            for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2 + i; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r * 0.52, fy + Math.sin(a) * r * 0.52, r * 0.44, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#b45309"; ctx.beginPath(); ctx.arc(fx, fy, r * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          // Pink 5-Petal Hoa Đào on Left
          for (let i = 0; i < 6; i++) {
            const fx = W * (0.08 + i * 0.048) + Math.cos(t * 1.3 + i) * 3 * sc, fy = H * (0.14 + (i % 3) * 0.05);
            const r = (11 + (i % 2) * 3) * sc;
            radialBloom(ctx, fx, fy, r * 2.2, "rgba(244, 114, 182, 0.22)");
            ctx.fillStyle = "#f472b6";
            for (let p = 0; p < 5; p++) { const a = (p / 5) * Math.PI * 2 + i; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * r * 0.52, fy + Math.sin(a) * r * 0.52, r * 0.44, 0, Math.PI * 2); ctx.fill(); }
            ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(fx, fy, r * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          // 2 Swaying Red Silk Tet Lanterns
          for (let l = 0; l < 2; l++) {
            const lx = W * (0.85 + l * 0.09) + Math.sin(t * 1.3 + l * 1.6) * 7 * sc, ly = H * (0.30 + l * 0.09);
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(W * (0.85 + l * 0.09), H * 0.14); ctx.lineTo(lx, ly - 24 * sc); ctx.stroke();
            radialBloom(ctx, lx, ly, 56 * sc, "rgba(239, 68, 68, 0.28)");
            ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(lx, ly, 17 * sc, 23 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lx, ly + 23 * sc); ctx.lineTo(lx, ly + 42 * sc); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneSakuraBloom": {
          // Redesigned True Japanese Sakura: Arching Dark Cherry Tree Bough + Lush 5-Notched-Petal Pink Sakura Clusters!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Glowing pale pink moon in upper-left
          radialBloom(ctx, W * 0.16, H * 0.22, 110 * sc, "rgba(251, 207, 232, 0.18)");
          ctx.fillStyle = "rgba(253, 242, 248, 0.85)"; ctx.beginPath(); ctx.arc(W * 0.16, H * 0.22, 34 * sc, 0, Math.PI * 2); ctx.fill();
          // Sweeping Dark Sakura Tree Branch across top-right
          ctx.strokeStyle = "#2d1424"; ctx.lineWidth = 10 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.12); ctx.bezierCurveTo(W * 0.82, H * 0.16, W * 0.68, H * 0.30, W * 0.48, H * 0.22); ctx.stroke();
          ctx.lineWidth = 5 * sc;
          ctx.beginPath(); ctx.moveTo(W * 0.78, H * 0.20); ctx.quadraticCurveTo(W * 0.74, H * 0.36, W * 0.62, H * 0.42); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(W * 0.88, H * 0.15); ctx.quadraticCurveTo(W * 0.86, H * 0.32, W * 0.96, H * 0.40); ctx.stroke();
          // True 5-Notched-Petal Sakura Blossoms!
          const drawSakura = (bx, by, r, rot) => {
            ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
            for (let p = 0; p < 5; p++) {
              ctx.save(); ctx.rotate((p / 5) * Math.PI * 2);
              ctx.fillStyle = "#fbcfe8"; ctx.strokeStyle = "rgba(244, 114, 182, 0.65)"; ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.bezierCurveTo(-r * 0.48, -r * 0.35, -r * 0.42, -r * 0.95, -r * 0.12, -r);
              ctx.lineTo(0, -r * 0.82); // Signature sakura petal notch!
              ctx.lineTo(r * 0.12, -r);
              ctx.bezierCurveTo(r * 0.42, -r * 0.95, r * 0.48, -r * 0.35, 0, 0);
              ctx.fill(); ctx.stroke(); ctx.restore();
            }
            ctx.fillStyle = "#db2777"; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          };
          const bloomsPts = [[0.92,0.14,20],[0.84,0.18,22],[0.76,0.23,19],[0.68,0.27,21],[0.58,0.24,18],[0.50,0.22,16],[0.74,0.34,19],[0.64,0.40,17],[0.88,0.28,20],[0.94,0.38,18],[0.80,0.12,15]];
          for (let i = 0; i < bloomsPts.length; i++) {
            const [fx, fy, fr] = bloomsPts[i];
            const bx = W * fx + Math.sin(t * 1.2 + i) * 3 * sc, by = H * fy + Math.cos(t * 1.1 + i) * 2.5 * sc;
            radialBloom(ctx, bx, by, fr * 2.1 * sc, "rgba(244, 114, 182, 0.18)");
            drawSakura(bx, by, fr * sc, t * 0.08 + i * 0.7);
          }
          ctx.restore();
          break;
        }
        case "sceneNoel": {
          // Upgraded Christmas Night: Snow Floor + Lush Layered Tree + Colorful Gift Boxes + Flying Santa Sleigh & Reindeer!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const tx = W * 0.80, baseY = H * 0.88;
          ctx.save();
          // Glowing Full Winter Moon (Top-Left)
          const mx = W * 0.18, my = H * 0.22;
          radialBloom(ctx, mx, my, 120 * sc, "rgba(224, 242, 254, 0.22)");
          ctx.fillStyle = "#f0f9ff"; ctx.beginPath(); ctx.arc(mx, my, 38 * sc, 0, Math.PI * 2); ctx.fill();
          // Flying Santa Claus on Sleigh Pulled by 3 Reindeer Gliding Across Night Sky!
          const sx = ((t * 58) % (W + 320)) - 160, sy = H * 0.22 + Math.sin(t * 2.2) * 10 * sc;
          ctx.save(); ctx.translate(sx, sy);
          ctx.fillStyle = "#091526"; ctx.strokeStyle = "rgba(250, 204, 21, 0.55)"; ctx.lineWidth = 1.4 * sc;
          // Sleigh + Santa silhouette
          ctx.beginPath(); ctx.moveTo(-48 * sc, 10 * sc); ctx.lineTo(-10 * sc, 10 * sc); ctx.quadraticCurveTo(0, 10 * sc, 6 * sc, -4 * sc); ctx.lineTo(-12 * sc, -4 * sc); ctx.lineTo(-18 * sc, -18 * sc); ctx.lineTo(-42 * sc, -14 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(-28 * sc, -20 * sc, 8 * sc, 0, Math.PI * 2); ctx.fill(); // Santa hat/coat
          // Reins line + 3 Reindeer silhouettes with antlers & glowing red Rudolph nose!
          ctx.strokeStyle = "rgba(254, 240, 138, 0.50)"; ctx.beginPath(); ctx.moveTo(-4 * sc, -2 * sc); ctx.lineTo(106 * sc, -6 * sc); ctx.stroke();
          for (let d = 0; d < 3; d++) {
            const rx = (34 + d * 34) * sc, ry = Math.sin(t * 5 + d) * 4 * sc;
            ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.ellipse(rx, ry, 11 * sc, 5.5 * sc, -0.1, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(rx + 10 * sc, ry - 7 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill();
            if (d === 2) { ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(rx + 14 * sc, ry - 7 * sc, 2.5 * sc, 0, Math.PI * 2); ctx.fill(); }
          }
          ctx.restore();
          // Rolling White Snow Floor Along Bottom
          const sg = ctx.createLinearGradient(0, H * 0.82, 0, H);
          sg.addColorStop(0, "rgba(224, 242, 254, 0.34)"); sg.addColorStop(1, "rgba(186, 230, 253, 0.16)");
          ctx.fillStyle = sg;
          ctx.beginPath(); ctx.moveTo(0, H * 0.88); ctx.quadraticCurveTo(W * 0.35, H * 0.82, W * 0.70, H * 0.88); ctx.quadraticCurveTo(W * 0.88, H * 0.91, W, H * 0.84); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
          // Tree Trunk
          ctx.fillStyle = "#451a03"; ctx.fillRect(tx - 14 * sc, baseY - 26 * sc, 28 * sc, 34 * sc);
          // Lush 4-Tier Pine Tree with Depth & Snow Tips
          radialBloom(ctx, tx, baseY - 135 * sc, 180 * sc, "rgba(250, 204, 21, 0.16)");
          for (let tier = 0; tier < 4; tier++) {
            const tw = (128 - tier * 24) * sc, ty = baseY - (26 + tier * 52) * sc, th = (78 - tier * 6) * sc;
            ctx.fillStyle = tier % 2 === 0 ? "#064e3b" : "#047857";
            ctx.strokeStyle = "rgba(167, 243, 208, 0.45)"; ctx.lineWidth = 1.6 * sc;
            ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx - tw, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          // Shining Golden Star Topper
          const starY = baseY - 252 * sc;
          radialBloom(ctx, tx, starY, 36 * sc, "rgba(254, 240, 138, 0.62)");
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = (i % 2 === 0 ? 16 : 7) * sc;
            i === 0 ? ctx.moveTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr) : ctx.lineTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
          // Twinkling Fairy Bulbs
          const lCols = ["#facc15", "#f87171", "#38bdf8", "#fde68a", "#4ade80"];
          for (let i = 0; i < 20; i++) {
            const prog = i / 20, ly = baseY - (36 + prog * 192) * sc, spread = (1 - prog * 0.82) * 94 * sc;
            const lx = tx + Math.sin(i * 2.2) * spread, twk = 0.45 + 0.55 * Math.sin(t * 3.8 + i * 1.4);
            ctx.fillStyle = lCols[i % lCols.length]; ctx.globalAlpha = twk;
            ctx.beginPath(); ctx.arc(lx, ly, (3.2 + twk * 1.8) * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          // Colorful Ribbon-Wrapped Gift Boxes Under Tree!
          const gifts = [[-64, 28, 24, "#dc2626", "#facc15"], [-32, 34, 28, "#2563eb", "#f8fafc"], [32, 30, 26, "#16a34a", "#facc15"], [66, 26, 22, "#9333ea", "#fde047"]];
          for (const [gx, gw, gh, gc, rc] of gifts) {
            const x = tx + gx * sc - gw * sc * 0.5, y = baseY - gh * sc + 8 * sc;
            ctx.fillStyle = gc; ctx.fillRect(x, y, gw * sc, gh * sc);
            ctx.fillStyle = rc; ctx.fillRect(x + gw * sc * 0.42, y, gw * sc * 0.16, gh * sc); ctx.fillRect(x, y + gh * sc * 0.42, gw * sc, gh * sc * 0.16);
          }
          ctx.restore();
          break;
        }
        case "sceneBoba2d": {
          // Fixed Zero-Gap Animated Layered Caramel Milk-Tea Waves + Translucent Ice Cubes + Cute 2D Vector Boba Cup!
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          const waves = [
            { y: 0.74, amp: 13, freq: 0.006, spd: 0.9, col: "rgba(180, 120, 65, 0.36)" },
            { y: 0.82, amp: 11, freq: 0.008, spd: -1.1, col: "rgba(146, 86, 40, 0.48)" },
            { y: 0.90, amp: 8, freq: 0.010, spd: 1.4, col: "rgba(96, 52, 22, 0.65)" }
          ];
          for (const wv of waves) {
            ctx.fillStyle = wv.col;
            ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W + 24; x += 20) {
              const cx = Math.min(x, W);
              ctx.lineTo(cx, H * wv.y + Math.sin(cx * wv.freq + t * wv.spd) * wv.amp * sc);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
          // Translucent Bobbing Ice Cubes
          for (let i = 0; i < 3; i++) {
            const cx = W * (0.18 + i * 0.30) + Math.sin(t * 0.9 + i * 2) * 8 * sc;
            const cy = H * (0.78 + (i % 2) * 0.05) + Math.cos(t * 1.3 + i) * 6 * sc;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.8 + i) * 0.18);
            ctx.fillStyle = "rgba(255, 250, 240, 0.22)"; ctx.strokeStyle = "rgba(255, 250, 240, 0.55)"; ctx.lineWidth = 1.6 * sc;
            const s = 26 * sc;
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.5, -s * 0.5, s, s, 6 * sc) : ctx.rect(-s * 0.5, -s * 0.5, s, s); ctx.fill(); ctx.stroke();
            ctx.restore();
          }
          // Cute 2D Vector Boba Cup tucked at bottom-right
          const bx = W * 0.88, by = H * 0.82 + Math.sin(t * 1.5) * 4 * sc;
          ctx.save(); ctx.translate(bx, by);
          ctx.strokeStyle = "#fde68a"; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.moveTo(4 * sc, -48 * sc); ctx.lineTo(14 * sc, -78 * sc); ctx.stroke(); // straw
          ctx.fillStyle = "rgba(245, 222, 185, 0.88)"; ctx.strokeStyle = "#fffbeb"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.moveTo(-24 * sc, -36 * sc); ctx.lineTo(24 * sc, -36 * sc); ctx.lineTo(18 * sc, 28 * sc); ctx.lineTo(-18 * sc, 28 * sc); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, -36 * sc, 24 * sc, Math.PI, 0); ctx.stroke(); // dome lid
          ctx.fillStyle = "#29140a";
          for (const [px0, py0] of [[-9,18],[0,21],[9,17],[-5,10],[6,11]]) { ctx.beginPath(); ctx.arc(px0 * sc, py0 * sc, 4 * sc, 0, Math.PI * 2); ctx.fill(); }
          ctx.restore();
          ctx.restore();
          break;
        }




        case "lofiWindow": {
          // Cozy Lofi / Rainy Cafe Scene: Warm Hanging Edison Bulbs + Steaming Coffee Mug + Stacked Books + Music Notes
          const sc = Math.max(0.38, Math.min(1.18, minDim / 680));
          ctx.save();
          // Warm hanging Edison cafe bulbs along top
          [0.20, 0.45, 0.72].forEach((bx, idx) => {
            const lx = W * bx, cord = (26 + (idx % 2) * 18) * sc;
            ctx.strokeStyle = "rgba(251, 191, 36, 0.38)"; ctx.lineWidth = 1.4 * sc;
            ctx.beginPath(); ctx.moveTo(lx, 0); ctx.lineTo(lx, cord); ctx.stroke();
            radialBloom(ctx, lx, cord + 6 * sc, 36 * sc, "rgba(251, 191, 36, 0.24)");
            ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(lx, cord + 5 * sc, 5 * sc, 0, Math.PI * 2); ctx.fill();
          });
          // Steaming Coffee Mug + Books bottom-right
          const cx = W * 0.82, cy = H * 0.80;
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, -14 * sc, 64 * sc, "rgba(251, 191, 36, 0.22)");
          // Book stack underneath
          ctx.fillStyle = "#4c1d95"; ctx.fillRect(-38 * sc, 16 * sc, 76 * sc, 10 * sc);
          ctx.fillStyle = "#92400e"; ctx.fillRect(-32 * sc, 7 * sc, 64 * sc, 9 * sc);
          // Mug
          ctx.fillStyle = "#f5f5f4"; ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.roundRect(-20 * sc, -26 * sc, 40 * sc, 33 * sc, [4 * sc, 4 * sc, 12 * sc, 12 * sc]); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(20 * sc, -10 * sc, 9 * sc, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
          // Rising curly steam
          ctx.strokeStyle = "rgba(254, 243, 199, 0.65)"; ctx.lineWidth = 2 * sc; ctx.lineCap = "round";
          for (let s = -1; s <= 1; s++) {
            const ph = t * 2.2 + s * 1.4;
            ctx.beginPath(); ctx.moveTo(s * 9 * sc, -30 * sc);
            ctx.quadraticCurveTo(s * 9 * sc + Math.sin(ph) * 7 * sc, -44 * sc, s * 9 * sc - Math.sin(ph) * 5 * sc, -58 * sc);
            ctx.stroke();
          }
          // Floating music notes
          ctx.font = `700 ${Math.round(16 * sc)}px sans-serif`;
          ctx.fillStyle = "rgba(253, 224, 71, 0.72)";
          ctx.fillText("♪", -44 * sc, -34 * sc - ((t * 14) % 24) * sc);
          ctx.fillText("♫", 30 * sc, -44 * sc - (((t * 14) + 12) % 24) * sc);
          ctx.restore();
          break;
        }

        case "heroEmblem": {
          // BOLD, LARGE, UNMISTAKABLE 2D VECTOR EMBLEMS FOR ALL 12 MARVEL & DC HEROES
          const sc = Math.max(0.46, Math.min(1.28, minDim / 640));
          const cx = W * (l.x ?? 0.78);
          const cy = H * (l.y ?? 0.48);
          const v = l.variant || "arcReactor";
          const pulse = 0.76 + 0.24 * Math.sin(t * 2.8);
          ctx.save();
          ctx.translate(cx, cy);

          if (v === "arcReactor") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(56, 189, 248, ${(0.38 * pulse).toFixed(3)})`);
            ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 3.6 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
            ctx.save(); ctx.rotate(t * 0.45);
            for (let k = 0; k < 10; k++) {
              const a = (k * Math.PI * 2) / 10;
              ctx.strokeStyle = k % 2 === 0 ? "#bae6fd" : "#38bdf8"; ctx.lineWidth = 6 * sc;
              ctx.beginPath(); ctx.arc(0, 0, R * 0.78, a, a + 0.34); ctx.stroke();
            }
            ctx.restore();
            // MK-85 Triangular Core
            ctx.fillStyle = "rgba(224, 242, 254, 0.94)"; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.5 * sc;
            ctx.beginPath(); ctx.moveTo(0, R * 0.46); ctx.lineTo(-R * 0.44, -R * 0.28); ctx.lineTo(R * 0.44, -R * 0.28); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "batSignal") {
            const R = 64 * sc;
            // Dramatic spotlight beam from bottom-left
            const bg2 = ctx.createLinearGradient(-R * 3.2, R * 3.0, 0, 0);
            bg2.addColorStop(0, "rgba(254, 240, 138, 0.03)"); bg2.addColorStop(1, "rgba(254, 240, 138, 0.28)");
            ctx.fillStyle = bg2;
            ctx.beginPath(); ctx.moveTo(-R * 3.0, R * 3.2); ctx.lineTo(-R * 0.96, -R * 0.32); ctx.lineTo(R * 0.96, R * 0.32); ctx.closePath(); ctx.fill();
            radialBloom(ctx, 0, 0, R * 2.4, "rgba(254, 240, 138, 0.35)");
            ctx.fillStyle = "rgba(254, 249, 195, 0.90)";
            ctx.beginPath(); ctx.ellipse(0, 0, R, R * 0.64, -0.1, 0, Math.PI * 2); ctx.fill();
            // Sharp Iconic Bat Silhouette
            ctx.fillStyle = "#090d16";
            ctx.beginPath();
            ctx.moveTo(0, -R * 0.22); ctx.lineTo(-R * 0.11, -R * 0.42); ctx.lineTo(-R * 0.16, -R * 0.18);
            ctx.quadraticCurveTo(-R * 0.56, -R * 0.42, -R * 0.88, -R * 0.06);
            ctx.quadraticCurveTo(-R * 0.60, R * 0.06, -R * 0.46, R * 0.28);
            ctx.quadraticCurveTo(-R * 0.24, R * 0.10, 0, R * 0.40);
            ctx.quadraticCurveTo(R * 0.24, R * 0.10, R * 0.46, R * 0.28);
            ctx.quadraticCurveTo(R * 0.60, R * 0.06, R * 0.88, -R * 0.06);
            ctx.quadraticCurveTo(R * 0.56, -R * 0.42, R * 0.16, -R * 0.18);
            ctx.lineTo(R * 0.11, -R * 0.42); ctx.closePath(); ctx.fill();
          } else if (v === "doomMask") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, `rgba(16, 185, 129, ${(0.34 * pulse).toFixed(3)})`);
            // Green Latverian Hood
            ctx.fillStyle = "#064e3b"; ctx.strokeStyle = "#34d399"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 1.15); ctx.quadraticCurveTo(R * 1.05, -R * 0.55, R * 0.88, R * 0.85);
            ctx.lineTo(-R * 0.88, R * 0.85); ctx.quadraticCurveTo(-R * 1.05, -R * 0.55, 0, -R * 1.15); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Brushed Steel Doom Faceplate
            const mg = ctx.createLinearGradient(-R * 0.6, -R * 0.7, R * 0.6, R * 0.7);
            mg.addColorStop(0, "#cbd5e1"); mg.addColorStop(0.5, "#64748b"); mg.addColorStop(1, "#334155");
            ctx.fillStyle = mg; ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(-R * 0.56, -R * 0.55); ctx.lineTo(R * 0.56, -R * 0.55);
            ctx.lineTo(R * 0.48, R * 0.44); ctx.lineTo(0, R * 0.72); ctx.lineTo(-R * 0.48, R * 0.44); ctx.closePath(); ctx.fill(); ctx.stroke();
            // Glowing Emerald Eyes
            ctx.fillStyle = "#34d399";
            ctx.beginPath(); ctx.moveTo(-R * 0.40, -R * 0.16); ctx.lineTo(-R * 0.10, -R * 0.08); ctx.lineTo(-R * 0.36, -R * 0.01); ctx.closePath(); ctx.fill();
            ctx.beginPath(); ctx.moveTo(R * 0.40, -R * 0.16); ctx.lineTo(R * 0.10, -R * 0.08); ctx.lineTo(R * 0.36, -R * 0.01); ctx.closePath(); ctx.fill();
            // Steel Mouth Grille
            ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.4 * sc;
            for (let g = -3; g <= 3; g++) { ctx.beginPath(); ctx.moveTo(g * 6.5 * sc, R * 0.18); ctx.lineTo(g * 6.5 * sc, R * 0.46); ctx.stroke(); }
          } else if (v === "mjolnir") {
            const R = 60 * sc;
            ctx.rotate(-0.34);
            radialBloom(ctx, 0, -R * 0.25, R * 2.8, `rgba(56, 189, 248, ${(0.38 * pulse).toFixed(3)})`);
            ctx.fillStyle = "#78350f"; ctx.fillRect(-R * 0.11, R * 0.08, R * 0.22, R * 1.15);
            ctx.strokeStyle = "#d97706"; ctx.lineWidth = 2.2 * sc;
            for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.moveTo(-R * 0.11, R * (0.24 + k * 0.18)); ctx.lineTo(R * 0.11, R * (0.30 + k * 0.18)); ctx.stroke(); }
            const hg = ctx.createLinearGradient(-R * 0.72, -R * 0.65, R * 0.72, R * 0.12);
            hg.addColorStop(0, "#e2e8f0"); hg.addColorStop(0.5, "#94a3b8"); hg.addColorStop(1, "#475569");
            ctx.fillStyle = hg; ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.roundRect(-R * 0.72, -R * 0.64, R * 1.44, R * 0.78, 8 * sc); ctx.fill(); ctx.stroke();
            // Electric Asgardian Rune
            ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 2.2 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 0.50); ctx.lineTo(0, -R * 0.02); ctx.moveTo(-R * 0.22, -R * 0.36); ctx.lineTo(R * 0.22, -R * 0.16); ctx.stroke();
          } else if (v === "infinityGauntlet") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.6, "rgba(168, 85, 247, 0.30)");
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3.2 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R * 0.96, 0, Math.PI * 2); ctx.stroke();
            const stones = [
              ["#a855f7", -R * 0.54, -R * 0.34], ["#3b82f6", -R * 0.18, -R * 0.44],
              ["#ef4444", R * 0.18, -R * 0.44], ["#f97316", R * 0.54, -R * 0.34],
              ["#22c55e", -R * 0.42, R * 0.24], ["#facc15", 0, R * 0.06]
            ];
            stones.forEach(([col, sx, sy], idx) => {
              const sr = (idx === 5 ? 15 : 10.5) * sc;
              radialBloom(ctx, sx, sy, sr * 2.8, col);
              ctx.fillStyle = col; ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2 * sc;
              ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 1.28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            });
          } else if (v === "scarletCrown") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, `rgba(239, 68, 68, ${(0.38 * pulse).toFixed(3)})`);
            // Swirling Chaos Hex Aura
            ctx.save(); ctx.rotate(-t * 0.4);
            ctx.strokeStyle = "rgba(248, 113, 113, 0.55)"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3;
              if (k === 0) ctx.moveTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1);
              else ctx.lineTo(Math.cos(a) * R * 1.1, Math.sin(a) * R * 1.1);
            }
            ctx.closePath(); ctx.stroke(); ctx.restore();
            // Iconic Scarlet Witch Crown
            ctx.fillStyle = "rgba(220, 38, 38, 0.92)"; ctx.strokeStyle = "#fca5a5"; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath();
            ctx.moveTo(-R * 0.96, R * 0.36); ctx.lineTo(-R * 0.64, -R * 0.78); ctx.lineTo(-R * 0.22, -R * 0.12);
            ctx.lineTo(0, -R * 0.56); ctx.lineTo(R * 0.22, -R * 0.12); ctx.lineTo(R * 0.64, -R * 0.78);
            ctx.lineTo(R * 0.96, R * 0.36); ctx.lineTo(R * 0.44, R * 0.10); ctx.lineTo(0, R * 0.44);
            ctx.lineTo(-R * 0.44, R * 0.10); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "mindStone") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(250, 204, 21, ${(0.42 * pulse).toFixed(3)})`);
            ctx.strokeStyle = "rgba(45, 212, 191, 0.75)"; ctx.lineWidth = 2.8 * sc;
            ctx.beginPath(); ctx.moveTo(-R * 1.15, -R * 0.16); ctx.lineTo(-R * 0.46, R * 0.42); ctx.lineTo(R * 0.46, R * 0.42); ctx.lineTo(R * 1.15, -R * 0.16); ctx.stroke();
            ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 2.6 * sc;
            ctx.beginPath(); ctx.moveTo(0, -R * 0.76); ctx.lineTo(R * 0.48, 0); ctx.lineTo(0, R * 0.76); ctx.lineTo(-R * 0.48, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "moonCrescent") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(226, 232, 240, 0.32)");
            ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2.4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R, 0.45, Math.PI * 2 - 0.45);
            ctx.arc(R * 0.42, 0, R * 0.76, Math.PI * 2 - 0.65, 0.65, true);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "flashBolt") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(250, 204, 21, ${(0.38 * pulse).toFixed(3)})`);
            ctx.fillStyle = "rgba(248, 250, 252, 0.92)"; ctx.strokeStyle = "#fde047"; ctx.lineWidth = 4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            ctx.moveTo(R * 0.32, -R * 1.12); ctx.lineTo(-R * 0.38, -R * 0.04); ctx.lineTo(R * 0.06, -R * 0.04);
            ctx.lineTo(-R * 0.32, R * 1.12); ctx.lineTo(R * 0.42, R * 0.06); ctx.lineTo(-R * 0.04, R * 0.06);
            ctx.closePath(); ctx.fill(); ctx.stroke();
          } else if (v === "kryptonCrest") {
            const R = 64 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(59, 130, 246, 0.32)");
            ctx.fillStyle = "#dc2626"; ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4.2 * sc;
            ctx.beginPath();
            ctx.moveTo(-R * 0.64, -R * 0.56); ctx.lineTo(R * 0.64, -R * 0.56); ctx.lineTo(R * 0.92, -R * 0.10);
            ctx.lineTo(0, R * 0.88); ctx.lineTo(-R * 0.92, -R * 0.10); ctx.closePath();
            ctx.fill(); ctx.stroke();
            ctx.strokeStyle = "#fde047"; ctx.lineWidth = 7.5 * sc; ctx.lineCap = "round";
            ctx.beginPath(); ctx.moveTo(R * 0.38, -R * 0.24); ctx.bezierCurveTo(-R * 0.46, -R * 0.36, -R * 0.46, 0, 0, R * 0.06);
            ctx.bezierCurveTo(R * 0.46, R * 0.12, R * 0.34, R * 0.44, -R * 0.28, R * 0.38); ctx.stroke();
          } else if (v === "trident") {
            const R = 62 * sc;
            radialBloom(ctx, 0, 0, R * 2.8, "rgba(20, 184, 166, 0.32)");
            ctx.strokeStyle = "#facc15"; ctx.lineWidth = 4.8 * sc; ctx.lineCap = "round"; ctx.lineJoin = "round";
            ctx.beginPath(); ctx.moveTo(0, R * 1.15); ctx.lineTo(0, -R * 0.95); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(-R * 0.56, -R * 0.72); ctx.quadraticCurveTo(-R * 0.58, R * 0.08, 0, R * 0.16);
            ctx.quadraticCurveTo(R * 0.58, R * 0.08, R * 0.56, -R * 0.72); ctx.stroke();
            ctx.fillStyle = "#fde047";
            [[0, -R * 1.05], [-R * 0.56, -R * 0.80], [R * 0.56, -R * 0.80]].forEach(([tx, ty]) => {
              ctx.beginPath(); ctx.moveTo(tx, ty - 12 * sc); ctx.lineTo(tx - 7 * sc, ty + 6 * sc); ctx.lineTo(tx + 7 * sc, ty + 6 * sc); ctx.closePath(); ctx.fill();
            });
          } else if (v === "gammaTrefoil") {
            const R = 60 * sc;
            radialBloom(ctx, 0, 0, R * 3.0, `rgba(34, 197, 94, ${(0.38 * pulse).toFixed(3)})`);
            // Jagged Gamma Cracks behind
            ctx.strokeStyle = "rgba(74, 222, 128, 0.62)"; ctx.lineWidth = 2.4 * sc;
            for (let c = 0; c < 5; c++) {
              const a = c * 1.25 + 0.3;
              ctx.beginPath(); ctx.moveTo(0, 0);
              ctx.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.8);
              ctx.lineTo(Math.cos(a + 0.14) * R * 1.45, Math.sin(a + 0.14) * R * 1.45);
              ctx.stroke();
            }
            ctx.rotate(t * 0.35);
            ctx.fillStyle = "rgba(34, 197, 94, 0.92)";
            for (let k = 0; k < 3; k++) {
              const a0 = k * (Math.PI * 2 / 3) - 0.45, a1 = a0 + 0.9;
              ctx.beginPath(); ctx.arc(0, 0, R, a0, a1); ctx.arc(0, 0, R * 0.34, a1, a0, true); ctx.closePath(); ctx.fill();
            }
            ctx.beginPath(); ctx.arc(0, 0, R * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
          break;
        }

        case "clouds": {
          const span = W + W * 0.44;
          for (let i = 0; i < (l.count ?? 8); i++) {
            const cx2 = ((i * (W * 0.22) + t * (W * 0.014 + (i % 3) * (W * 0.004))) % span) - W * 0.22;
            const cy2 = H * (0.14 + (i % 4) * 0.22) + py * 0.3;
            const rad = Math.max(36, minDim * (0.14 + (i % 3) * 0.04));
            radialBloom(ctx, cx2, cy2, rad, l.color || "rgba(224,242,254,0.16)");
            radialBloom(ctx, cx2 + rad * 0.5, cy2 + rad * 0.12, rad * 0.7, "rgba(186,230,253,0.12)");
          }
          break;
        }
        case "koi": {
          const fScale = Math.max(0.45, Math.min(1.15, minDim / 820));
          for (let i = 0; i < pool.length; i++) {
            const f = pool[i]; f.x = (f.x + f.vx * s.speed + 1.2) % 1.2;
            const dir = f.vx >= 0 ? 1 : -1, fx = (f.x - 0.1) * W, fy = f.y * H + Math.sin(t * 1.35 + f.phase) * (H * 0.025), sc = f.sz * fScale;
            ctx.save(); ctx.translate(fx, fy); ctx.scale(dir * sc, sc);
            const wag = Math.sin(t * 4.4 + f.phase) * 6.5;
            ctx.fillStyle = "rgba(0,0,0,0.22)"; ctx.beginPath(); ctx.ellipse(2, 10, 22, 6.5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = f.hue; ctx.globalAlpha = 0.65; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-36, -10 + wag); ctx.lineTo(-29, wag * 0.45); ctx.lineTo(-36, 10 + wag); ctx.closePath(); ctx.fill();
            ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.ellipse(0, 0, 23, 7.6, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = f.spot; ctx.beginPath(); ctx.ellipse(5, -1, 7.5, 4.2, 0.18, 0, Math.PI * 2); ctx.fill(); ctx.restore();
          }
          break;
        }
        case "fireflies": {
          const scaleF = Math.max(0.6, minDim / 800);
          for (let i = 0; i < pool.length; i++) {
            const f = pool[i]; f.x = (f.x + f.vx * s.speed + 1) % 1; f.y = (f.y + f.vy * s.speed + 1) % 1;
            const glow = 0.22 + 0.78 * Math.abs(Math.sin(t * 1.75 + f.p)), fx = f.x * W + Math.sin(t * 0.8 + f.p) * (W * 0.012), fy = f.y * H + Math.cos(t * 0.7 + f.p) * (H * 0.012), rad = f.r * scaleF;
            radialBloom(ctx, fx, fy, Math.max(6, rad * 8), `rgba(${l.rgb || "190,242,100"}, ${(glow * 0.26).toFixed(2)})`);
            ctx.fillStyle = `rgba(254,249,195,${glow.toFixed(2)})`; ctx.beginPath(); ctx.arc(fx, fy, Math.max(1, rad * 0.85), 0, Math.PI * 2); ctx.fill();
          }
          break;
        }
        case "jellyfish": {
          const scaleJ = Math.max(0.45, Math.min(1.15, minDim / 800));
          for (let i = 0; i < pool.length; i++) {
            const j = pool[i], jx = j.x * W + Math.sin(t * 0.62 + j.p) * (W * 0.018), jy = j.y * H + Math.cos(t * 0.82 + j.p) * (H * 0.022), pulse = 1 + Math.sin(t * 2.1 + j.p) * 0.09, sc = j.sz * scaleJ;
            radialBloom(ctx, jx, jy, Math.max(20, 68 * sc), j.c === "#f472b6" ? "rgba(244,114,182,0.20)" : "rgba(56,189,248,0.20)");
            ctx.save(); ctx.translate(jx, jy); ctx.scale(sc * pulse, sc / pulse);
            ctx.fillStyle = j.c; ctx.globalAlpha = 0.46; ctx.beginPath(); ctx.arc(0, 0, 26, Math.PI, 0); ctx.quadraticCurveTo(0, 8, -26, 0); ctx.fill();
            ctx.globalAlpha = 0.74; ctx.beginPath(); ctx.arc(0, -6, 11, Math.PI, 0); ctx.fill();
            ctx.strokeStyle = j.c; ctx.globalAlpha = 0.58; ctx.lineWidth = 1.5;
            for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 8, 2); ctx.bezierCurveTo(k * 10 + Math.sin(t * 2.5 + k) * 12, 26, k * 8 - Math.cos(t * 2.3 + k) * 10, 50, k * 9, 74); ctx.stroke(); }
            ctx.restore();
          }
          break;
        }
        case "petals": {
          const scaleP = Math.max(0.55, Math.min(1.15, minDim / 820));
          for (let i = 0; i < pool.length; i++) {
            const p = pool[i]; const sm = (s.step || 1) * s.speed; p.x = (p.x + p.vx * sm + 1) % 1; p.y = (p.y + p.vy * sm + 1) % 1;
            const sz = p.sz * scaleP;
            ctx.save(); ctx.translate(p.x * W + Math.sin(t * 1.35 + p.p) * (W * 0.014), p.y * H); ctx.rotate(t * 1.15 + p.p); ctx.scale(1, 0.48 + 0.52 * Math.abs(Math.sin(t * 1.9 + p.p)));
            ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.85, sz, -sz * 0.2); ctx.lineTo(sz * 0.65, 0); ctx.lineTo(sz, sz * 0.2); ctx.quadraticCurveTo(0, sz * 0.85, -sz, 0); ctx.closePath(); ctx.fill(); ctx.restore();
          }
          break;
        }
        default: {
          const scaleR = Math.max(0.65, Math.min(1.15, minDim / 900)), speedMult = l.speedMult ?? 1, edgeOnly = l.edgeOnly !== false;
          for (let i = 0; i < pool.length; i++) {
            const p = pool[i]; const sm = (s.step || 1) * s.speed * speedMult; p.x = (p.x + p.vx * sm + 1) % 1; p.y = (p.y + p.vy * sm + 1) % 1;
            let a = 0.24 + 0.56 * Math.abs(Math.sin(t * 1.8 + p.p));
            if (edgeOnly) a *= Math.min(1, 0.24 + Math.abs(p.x - 0.5) * 1.84);
            ctx.fillStyle = `rgba(${l.rgb || vigRgb}, ${a.toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * scaleR, 0, Math.PI * 2); ctx.fill();
          }
        }
      }
    }
  }

  function tick(ts) {
    if (s.unmounted || s.paused) return;
    const dt = s.lastTs ? clamp((ts - s.lastTs) / 1000, 0.001, 0.05) : 0.016;
    s.step = clamp(dt * 60, 0.25, 2.2);
    s.lastTs = ts; s.time += dt * s.speed;
    s.mouseX += (s.targetMouseX - s.mouseX) * 0.08; s.mouseY += (s.targetMouseY - s.mouseY) * 0.08;
    if (s.tingBurst > 0.004) s.tingBurst *= Math.pow(0.06, dt); else s.tingBurst = 0;

    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; renderFrame(); ctx.restore();
    if (!s.preview) {
      const dimA = clamp(s.dim, 0, 80) / 100;
      if (dimA > 0.004) { ctx.fillStyle = `rgba(4,6,14,${dimA.toFixed(3)})`; ctx.fillRect(0, 0, s.W, s.H); }
    }
    if (!s.unmounted && !s.paused) rafId = requestAnimationFrame(tick);
  }

  function unmount() {
    if (s.unmounted) return; s.unmounted = true; s.paused = true;
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (ro) { try { ro.disconnect(); } catch {} ro = null; }
    if (typeof window !== "undefined" && typeof window.removeEventListener === "function") window.removeEventListener("resize", onWinResize);
    try { ctx.clearRect(0, 0, s.W, s.H); } catch {}
  }
  unmount.pause = () => { if (!s.unmounted && !s.paused) { s.paused = true; if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } } };
  unmount.resume = () => { if (!s.unmounted && s.paused) { s.paused = false; s.lastTs = 0; rafId = requestAnimationFrame(tick); } };
  unmount.setConfig = (cfg = {}) => { if (cfg.dim !== undefined) s.dim = clamp(cfg.dim, 0, 80); if (cfg.speed !== undefined) s.speed = clamp(cfg.speed, 0.25, 3); };
  unmount.setPointer = (x, y, burst = 0) => { s.targetMouseX = clamp(x, -1, 1); s.targetMouseY = clamp(y, -1, 1); if (burst > 0) s.tingBurst = Math.min(1, s.tingBurst + burst); };
  unmount.resize = syncSize;

  function drawStaticSnapshot() {
    if (s.unmounted) return;
    if (s.time < 0.1) s.time = 1.6;
    ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; renderFrame(); ctx.restore();
    if (!s.preview) {
      const dimA = clamp(s.dim, 0, 80) / 100;
      if (dimA > 0.004) { ctx.fillStyle = `rgba(4,6,14,${dimA.toFixed(3)})`; ctx.fillRect(0, 0, s.W, s.H); }
    }
  }
  unmount.renderOnce = drawStaticSnapshot;
  if (s.paused) drawStaticSnapshot();
  else rafId = requestAnimationFrame(tick);
  return unmount;
}
