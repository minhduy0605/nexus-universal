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
          c: layer.colors ? layer.colors[i % layer.colors.length] : "rgba(228,228,231,0.34)"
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
            ctx.globalAlpha = f.alpha;
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = Math.max(1, f.r * 0.14);
            ctx.lineCap = "round";
            for (let b = 0; b < 6; b++) {
              ctx.rotate(Math.PI / 3);
              ctx.beginPath();
              ctx.moveTo(0, 0); ctx.lineTo(0, -f.r);
              ctx.moveTo(0, -f.r * 0.58); ctx.lineTo(f.r * 0.28, -f.r * 0.80);
              ctx.moveTo(0, -f.r * 0.58); ctx.lineTo(-f.r * 0.28, -f.r * 0.80);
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
          // Clean Full-Bleed Tiled Rubik Grid with Crisp Visible Seams & Subtle Animated Color Pulse (No Icons)
          const tile = Math.max(44, Math.min(78, Math.round(minDim / 11)));
          const gap = Math.max(3, Math.round(tile * 0.075));
          const cols = Math.ceil(W / tile) + 2;
          const rows = Math.ceil(H / tile) + 2;
          const offX = ((px || 0) * 10) % tile - tile;
          const offY = ((py || 0) * 10) % tile - tile;
          const palette = [
            "rgba(56, 189, 248, ",  // cyan/blue
            "rgba(250, 204, 21, ",  // yellow
            "rgba(239, 68, 68, ",   // red
            "rgba(34, 197, 94, ",   // green
            "rgba(249, 115, 22, ",  // orange
            "rgba(226, 232, 240, "  // white
          ];
          ctx.save();
          for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
              const x = offX + c * tile;
              const y = offY + r * tile;
              const inner = tile - gap;
              const hash = ((r * 73 + c * 37) ^ (r * 13 + c * 59)) & 255;
              const colIdx = (hash + Math.floor(r / 3) + Math.floor(c / 3)) % palette.length;
              const wave = 0.5 + 0.5 * Math.sin(t * 1.15 + c * 0.45 + r * 0.35 + (hash % 7));
              const isBlockBorderR = (r % 3 === 0);
              const isBlockBorderC = (c % 3 === 0);
              // Deep dark matte tile body
              ctx.fillStyle = "rgba(13, 20, 36, 0.92)";
              ctx.beginPath();
              ctx.roundRect ? ctx.roundRect(x + gap * 0.5, y + gap * 0.5, inner, inner, 6) : ctx.rect(x + gap * 0.5, y + gap * 0.5, inner, inner);
              ctx.fill();
              // Subtle colored Rubik sticker sheen on selected tiles + clear beveled edge
              const fillAlpha = 0.055 + wave * 0.13;
              ctx.fillStyle = palette[colIdx] + fillAlpha.toFixed(3) + ")";
              ctx.fill();
              // Top-left specular bevel line so every Rubik seam pops clearly
              ctx.strokeStyle = palette[colIdx] + (0.22 + wave * 0.30).toFixed(3) + ")";
              ctx.lineWidth = (isBlockBorderR || isBlockBorderC) ? 1.8 : 1.15;
              ctx.stroke();
              // Inner recessed facet highlight
              ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
              ctx.lineWidth = 1;
              ctx.strokeRect(x + gap * 0.5 + 3, y + gap * 0.5 + 3, inner - 6, inner - 6);
            }
          }
          // Prominent 3x3 Rubik block divider seams (vân khối Rubik rõ nét)
          ctx.strokeStyle = "rgba(2, 5, 12, 0.92)";
          ctx.lineWidth = Math.max(3, gap * 1.1);
          for (let c = 0; c <= cols; c += 3) {
            const x = offX + c * tile;
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
          }
          for (let r = 0; r <= rows; r += 3) {
            const y = offY + r * tile;
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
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
          const cx = W * (l.x ?? 0.64) + (px || 0) * 18;
          const cy = H * (l.y ?? 0.48) + (py || 0) * 14;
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
          // Stark MK-85 Multi-Ring Rotating Arc Reactor + HUD Telemetry Ticks + Repulsor Pulse
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.78 + px * 0.45, cy = H * 0.48 + py * 0.45;
          const R = 74 * sc;
          const pulse = 0.92 + 0.08 * Math.sin(t * 3.2);
          ctx.save();
          // Subtle Stark diagonal armor grid lines on left
          ctx.strokeStyle = "rgba(239, 68, 68, 0.10)"; ctx.lineWidth = 1.2;
          for (let i = 0; i < 6; i++) {
            const ox = (i * 110 + (t * 18) % 110) - 80;
            ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox - H * 0.35, H); ctx.stroke();
          }
          ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 3.4 * pulse, "rgba(56, 189, 248, 0.24)");
          radialBloom(ctx, 0, 0, R * 1.8 * pulse, "rgba(224, 242, 254, 0.26)");
          // Outer rotating HUD ticks
          ctx.save(); ctx.rotate(t * 0.22);
          ctx.strokeStyle = "rgba(250, 204, 21, 0.38)"; ctx.lineWidth = 2 * sc;
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            const r0 = R * 1.48, r1 = R * (i % 3 === 0 ? 1.66 : 1.56);
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
          }
          ctx.restore();
          // Counter-rotating energy coils
          ctx.save(); ctx.rotate(-t * 0.42);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.72)"; ctx.lineWidth = 5 * sc;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            ctx.beginPath(); ctx.arc(0, 0, R * 1.18, a, a + 0.38); ctx.stroke();
          }
          ctx.restore();
          // Inner glowing ring + MK-85 inverted triangle core
          ctx.strokeStyle = "rgba(186, 230, 253, 0.9)"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, Math.PI * 2); ctx.stroke();
          ctx.save();
          ctx.fillStyle = "rgba(125, 211, 252, 0.28)";
          ctx.strokeStyle = "rgba(224, 242, 254, 0.96)";
          ctx.lineWidth = 3.2 * sc;
          ctx.beginPath();
          for (let i = 0; i < 3; i++) {
            const a = Math.PI / 2 + (i * Math.PI * 2) / 3;
            const tx = Math.cos(a) * R * 0.72 * pulse, ty = Math.sin(a) * R * 0.72 * pulse;
            i === 0 ? ctx.moveTo(tx, ty) : ctx.lineTo(tx, ty);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneThor": {
          // Bifrost Diagonal Rainbow Prism Beams + Crackling Asgardian Lightning Core
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          const prismCols = ["rgba(56,189,248,0.14)", "rgba(99,102,241,0.12)", "rgba(192,132,252,0.11)", "rgba(244,114,182,0.09)", "rgba(250,204,21,0.08)"];
          for (let i = 0; i < 9; i++) {
            const bx = ((i * 0.14 + t * 0.03) % 1.3 - 0.15) * W;
            const bw = (22 + (i % 3) * 18) * sc;
            ctx.fillStyle = prismCols[i % prismCols.length];
            ctx.beginPath();
            ctx.moveTo(bx, 0); ctx.lineTo(bx + bw, 0);
            ctx.lineTo(bx - H * 0.36 + bw, H); ctx.lineTo(bx - H * 0.36, H);
            ctx.closePath(); ctx.fill();
          }
          // Glowing Stormbreaker / Mjolnir geometric rune emblem on right
          const cx = W * 0.80 + px * 0.4, cy = H * 0.46 + py * 0.4, R = 64 * sc;
          radialBloom(ctx, cx, cy, R * 3.2, "rgba(56, 189, 248, 0.24)");
          ctx.strokeStyle = "rgba(186, 230, 253, 0.55)"; ctx.lineWidth = 2.2 * sc;
          ctx.beginPath(); ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2); ctx.stroke();
          // Animated crackling electric arcs radiating from core
          for (let b = 0; b < 5; b++) {
            const ang = t * 0.9 + b * 1.26;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(224, 242, 254, 0.85)" : "rgba(56, 189, 248, 0.65)";
            ctx.lineWidth = (2.2 - b * 0.25) * sc;
            ctx.beginPath();
            let lx = cx, ly = cy;
            ctx.moveTo(lx, ly);
            for (let s = 1; s <= 6; s++) {
              const dist = s * 22 * sc;
              const jit = Math.sin(t * 16 + b * 4 + s * 3) * 12 * sc;
              lx = cx + Math.cos(ang) * dist - Math.sin(ang) * jit;
              ly = cy + Math.sin(ang) * dist + Math.cos(ang) * jit;
              ctx.lineTo(lx, ly);
            }
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneDoom": {
          // Moody OLED Emerald Latverian Mystic Hex Sigil + Arcane Rotating Runes
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.78 + px * 0.4, cy = H * 0.48 + py * 0.4, R = 82 * sc;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 3.2, "rgba(16, 185, 129, 0.22)");
          ctx.save(); ctx.rotate(t * 0.16);
          ctx.strokeStyle = "rgba(52, 211, 153, 0.48)"; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, R * 1.32, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, R * 1.16, 0, Math.PI * 2); ctx.stroke();
          // Double hexagram
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2 + k * (Math.PI / 6);
              const x = Math.cos(a) * R * 1.15, y = Math.sin(a) * R * 1.15;
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.restore();
          // Inner counter-rotating iron-mask visor geometry
          ctx.save(); ctx.rotate(-t * 0.25);
          ctx.strokeStyle = "rgba(110, 231, 183, 0.65)"; ctx.lineWidth = 2.4 * sc;
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.beginPath(); ctx.arc(0, 0, R * 0.74, a, a + 0.45); ctx.stroke();
          }
          ctx.restore();
          ctx.restore();
          break;
        }
        case "sceneWanda": {
          // Swirling Crimson Chaos Magic Hex Rings + Pulsing Energy Tendrils
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.76 + px * 0.45, cy = H * 0.48 + py * 0.45, R = 76 * sc;
          ctx.save(); ctx.translate(cx, cy);
          radialBloom(ctx, 0, 0, R * 3.8, "rgba(220, 38, 38, 0.26)");
          for (let ring = 0; ring < 3; ring++) {
            ctx.save();
            ctx.rotate(t * (ring % 2 === 0 ? 0.35 : -0.45) + ring);
            const rr = R * (0.65 + ring * 0.42) * (1 + Math.sin(t * 2.4 + ring) * 0.04);
            ctx.strokeStyle = ring === 0 ? "rgba(252, 165, 165, 0.78)" : "rgba(239, 68, 68, 0.52)";
            ctx.lineWidth = (2.8 - ring * 0.6) * sc;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
          }
          // Flowing chaos ribbons
          for (let w = 0; w < 5; w++) {
            ctx.strokeStyle = "rgba(248, 113, 113, 0.40)"; ctx.lineWidth = 2.2 * sc;
            ctx.beginPath();
            for (let s = 0; s <= 18; s++) {
              const ang = (w / 5) * Math.PI * 2 + s * 0.22 + t * 0.7;
              const rad = s * 8.5 * sc;
              const x = Math.cos(ang) * rad, y = Math.sin(ang) * rad;
              s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneMoonKnight": {
          // Silver Crescent Moon + Orbiting Crescent Darts + Egyptian Pyramid Horizon
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.78 + px * 0.35, cy = H * 0.34 + py * 0.35, R = 64 * sc;
          ctx.save();
          // Subtle dark Egyptian pyramid silhouettes at bottom
          ctx.fillStyle = "rgba(15, 23, 42, 0.68)";
          ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(W * 0.16, H * 0.74); ctx.lineTo(W * 0.32, H); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(W * 0.24, H); ctx.lineTo(W * 0.36, H * 0.80); ctx.lineTo(W * 0.48, H); ctx.closePath(); ctx.fill();
          // Crisp true-vector silver crescent moon (no dark overlap circle!)
          radialBloom(ctx, cx, cy, R * 3.6, "rgba(226, 232, 240, 0.20)");
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.35);
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath();
          ctx.arc(0, 0, R, Math.PI * 0.28, Math.PI * 1.72, false);
          ctx.arc(R * 0.38, 0, R * 0.82, Math.PI * 1.60, Math.PI * 0.40, true);
          ctx.closePath(); ctx.fill();
          ctx.restore();
          // 3 Orbiting silver crescent darts
          for (let d = 0; d < 3; d++) {
            const ang = t * 0.65 + (d * Math.PI * 2) / 3;
            const dx = cx + Math.cos(ang) * R * 1.75;
            const dy = cy + Math.sin(ang) * R * 1.15;
            ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang + Math.PI / 2);
            ctx.strokeStyle = "rgba(241, 245, 249, 0.78)"; ctx.lineWidth = 2.4 * sc;
            ctx.beginPath(); ctx.arc(0, 0, 12 * sc, -1.1, 1.1); ctx.stroke();
            ctx.restore();
          }
          ctx.restore();
          break;
        }
        case "sceneBlackPanther": {
          // Wakanda Vibranium Kinetic Hex-Weave + Pulsing Purple Claw-Slash Energy Waves
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const hexR = 32 * sc;
          const dx = hexR * 1.732, dy = hexR * 1.5;
          ctx.save();
          // Subtle animated kinetic hex-weave across right side
          for (let row = -1; row < Math.ceil(H / dy) + 1; row++) {
            for (let col = Math.floor((W * 0.45) / dx); col < Math.ceil(W / dx) + 2; col++) {
              const hx = col * dx + (row % 2 ? dx * 0.5 : 0) + px * 0.25;
              const hy = row * dy + py * 0.25;
              const wave = 0.5 + 0.5 * Math.sin(t * 2.2 - Math.hypot(hx - W * 0.82, hy - H * 0.48) * 0.015);
              if (wave < 0.35) continue;
              ctx.strokeStyle = `rgba(168, 85, 247, ${((wave - 0.35) * 0.42).toFixed(3)})`;
              ctx.lineWidth = 1.25 * sc;
              ctx.beginPath();
              for (let i = 0; i <= 6; i++) {
                const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
                const vx = hx + Math.cos(a) * hexR * 0.92, vy = hy + Math.sin(a) * hexR * 0.92;
                i === 0 ? ctx.moveTo(vx, vy) : ctx.lineTo(vx, vy);
              }
              ctx.stroke();
            }
          }
          // Kinetic pulse ring + 3 razor-sharp glowing Vibranium claw slashes
          const cx = W * 0.78 + px * 0.4, cy = H * 0.48 + py * 0.4;
          const pulseR = ((t * 95) % 240) * sc + 30 * sc;
          ctx.strokeStyle = `rgba(192, 132, 252, ${Math.max(0, 0.55 - pulseR / (280 * sc)).toFixed(3)})`;
          ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(cx, cy, pulseR, 0, Math.PI * 2); ctx.stroke();
          for (let c = -1; c <= 1; c++) {
            const glow = 0.55 + 0.45 * Math.sin(t * 3.0 + c * 0.6);
            ctx.strokeStyle = `rgba(216, 180, 254, ${(0.72 * glow).toFixed(3)})`;
            ctx.lineWidth = (3.4 - Math.abs(c) * 0.7) * sc;
            ctx.beginPath();
            ctx.moveTo(cx - 95 * sc + c * 22 * sc, cy - 85 * sc + c * 16 * sc);
            ctx.quadraticCurveTo(cx + c * 18 * sc, cy + c * 8 * sc, cx + 105 * sc + c * 22 * sc, cy + 88 * sc + c * 16 * sc);
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneBatman": {
          // Dark Gotham Skyline Silhouettes + Sweeping Bat-Signal Spotlight Beam
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const sx = W * 0.78 + Math.sin(t * 0.45) * 45 * sc + px * 0.3;
          const sy = H * 0.28 + Math.cos(t * 0.35) * 18 * sc + py * 0.3;
          const sr = 58 * sc;
          ctx.save();
          // Sweeping spotlight cone from bottom-left tower to sky
          const bx0 = W * 0.52, by0 = H * 0.96;
          const beam = ctx.createLinearGradient(bx0, by0, sx, sy);
          beam.addColorStop(0, "rgba(250, 204, 21, 0.04)");
          beam.addColorStop(0.75, "rgba(250, 204, 21, 0.14)");
          beam.addColorStop(1, "rgba(254, 240, 138, 0.24)");
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(bx0 - 12 * sc, by0); ctx.lineTo(sx - sr * 0.9, sy - sr * 0.2);
          ctx.lineTo(sx + sr * 0.9, sy + sr * 0.3); ctx.lineTo(bx0 + 12 * sc, by0);
          ctx.closePath(); ctx.fill();
          // Glowing signal disc + sleek geometric bat emblem
          radialBloom(ctx, sx, sy, sr * 2.4, "rgba(250, 204, 21, 0.22)");
          ctx.fillStyle = "rgba(254, 240, 138, 0.26)";
          ctx.beginPath(); ctx.ellipse(sx, sy, sr, sr * 0.68, -0.18, 0, Math.PI * 2); ctx.fill();
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.18);
          ctx.fillStyle = "#060812";
          ctx.beginPath();
          ctx.moveTo(0, -14 * sc); ctx.lineTo(7 * sc, -20 * sc); ctx.lineTo(10 * sc, -8 * sc);
          ctx.quadraticCurveTo(26 * sc, -18 * sc, 42 * sc, -4 * sc);
          ctx.quadraticCurveTo(26 * sc, 4 * sc, 16 * sc, 16 * sc);
          ctx.quadraticCurveTo(6 * sc, 8 * sc, 0, 18 * sc);
          ctx.quadraticCurveTo(-6 * sc, 8 * sc, -16 * sc, 16 * sc);
          ctx.quadraticCurveTo(-26 * sc, 4 * sc, -42 * sc, -4 * sc);
          ctx.quadraticCurveTo(-26 * sc, -18 * sc, -10 * sc, -8 * sc);
          ctx.lineTo(-7 * sc, -20 * sc); ctx.closePath(); ctx.fill();
          ctx.restore();
          // Moody Gotham gothic buildings along bottom edge
          const blds = [[0,0.22,0.11],[0.10,0.30,0.09],[0.18,0.18,0.12],[0.29,0.26,0.08],[0.62,0.24,0.10],[0.71,0.34,0.09],[0.80,0.22,0.11],[0.90,0.28,0.11]];
          ctx.fillStyle = "rgba(5, 8, 16, 0.88)";
          for (const [bx, bh, bw] of blds) {
            ctx.fillRect(bx * W, H * (1 - bh), bw * W, H * bh);
          }
          ctx.restore();
          break;
        }
        case "sceneSuperman": {
          // Kryptonian Yellow-Sun Solar Corona + Rising Golden/Crimson Sonic Speed Streaks
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const cx = W * 0.78 + px * 0.35, cy = H * 0.28 + py * 0.35, R = 60 * sc;
          ctx.save();
          radialBloom(ctx, cx, cy, R * 4.5, "rgba(250, 204, 21, 0.24)");
          radialBloom(ctx, cx, cy, R * 2.2, "rgba(239, 68, 68, 0.16)");
          // Rotating solar corona rays
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.14);
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const len = R * (1.8 + (i % 2) * 0.9 + Math.sin(t * 2 + i) * 0.2);
            const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
            g.addColorStop(0, "rgba(254, 240, 138, 0.55)"); g.addColorStop(1, "rgba(250, 204, 21, 0)");
            ctx.strokeStyle = g; ctx.lineWidth = (3.2 - (i % 2)) * sc;
            ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
          }
          // Glowing Kryptonian diamond crest frame
          ctx.rotate(-t * 0.14);
          ctx.strokeStyle = "rgba(250, 204, 21, 0.85)"; ctx.lineWidth = 2.8 * sc;
          ctx.beginPath();
          ctx.moveTo(-R * 0.52, -R * 0.36); ctx.lineTo(R * 0.52, -R * 0.36);
          ctx.lineTo(R * 0.74, -R * 0.04); ctx.lineTo(0, R * 0.72); ctx.lineTo(-R * 0.74, -R * 0.04);
          ctx.closePath(); ctx.stroke();
          ctx.restore();
          // Upward sonic flight streaks
          for (let s = 0; s < 10; s++) {
            const prog = (t * 0.65 + s * 0.17) % 1;
            const sx = ((s * 0.11 + 0.04) * W);
            const sy = H * (1.1 - prog * 1.3);
            ctx.strokeStyle = s % 2 === 0 ? "rgba(56, 189, 248, 0.28)" : "rgba(239, 68, 68, 0.26)";
            ctx.lineWidth = 2 * sc;
            ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx, sy + 75 * sc); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneFlash": {
          // High-Velocity Speed Force Golden-Red Lightning Streams Sweeping Across Screen
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Glowing Speed Force emblem ring on right
          const cx = W * 0.80 + px * 0.4, cy = H * 0.46 + py * 0.4, R = 64 * sc;
          radialBloom(ctx, cx, cy, R * 3.4, "rgba(239, 68, 68, 0.24)");
          radialBloom(ctx, cx, cy, R * 1.8, "rgba(250, 204, 21, 0.22)");
          ctx.strokeStyle = "rgba(250, 204, 21, 0.70)"; ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
          // Classic stylized lightning bolt inside emblem
          ctx.fillStyle = "rgba(254, 240, 138, 0.90)";
          ctx.beginPath();
          ctx.moveTo(cx + 12 * sc, cy - 48 * sc); ctx.lineTo(cx - 22 * sc, cy + 4 * sc);
          ctx.lineTo(cx - 2 * sc, cy + 4 * sc); ctx.lineTo(cx - 16 * sc, cy + 48 * sc);
          ctx.lineTo(cx + 24 * sc, cy - 6 * sc); ctx.lineTo(cx + 4 * sc, cy - 6 * sc);
          ctx.closePath(); ctx.fill();
          // Live high-speed horizontal lightning arcs zipping across canvas
          for (let b = 0; b < 6; b++) {
            const baseY = H * (0.16 + b * 0.14);
            const phase = t * (4.5 + b * 0.7) + b * 2.1;
            ctx.strokeStyle = b % 2 === 0 ? "rgba(250, 204, 21, 0.65)" : "rgba(248, 113, 113, 0.45)";
            ctx.lineWidth = (2.4 - (b % 3) * 0.5) * sc;
            ctx.beginPath();
            for (let s = 0; s <= 14; s++) {
              const x = (s / 14) * W;
              const y = baseY + Math.sin(phase + s * 1.3) * 14 * sc + Math.cos(phase * 1.7 - s * 2.1) * 7 * sc;
              s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneAquaman": {
          // Bioluminescent Deep-Sea Caustic Rays + Golden Atlantean Trident Crest + Rising Bubbles
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Shimmering underwater light shafts from surface
          for (let r = 0; r < 7; r++) {
            const rx = W * (0.08 + r * 0.14) + Math.sin(t * 0.6 + r) * 28 * sc;
            const rw = (36 + (r % 3) * 22) * sc;
            const g = ctx.createLinearGradient(rx, 0, rx + 70 * sc, H * 0.85);
            g.addColorStop(0, "rgba(45, 212, 191, 0.14)"); g.addColorStop(1, "rgba(6, 182, 212, 0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx + rw, 0); ctx.lineTo(rx + rw * 2.4, H); ctx.lineTo(rx - rw * 0.4, H); ctx.closePath(); ctx.fill();
          }
          // Glowing golden Trident silhouette on right
          const cx = W * 0.80 + px * 0.35, cy = H * 0.50 + py * 0.35;
          radialBloom(ctx, cx, cy - 30 * sc, 110 * sc, "rgba(250, 204, 21, 0.18)");
          ctx.strokeStyle = "rgba(253, 224, 71, 0.78)"; ctx.lineWidth = 3.6 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(cx, cy - 95 * sc); ctx.lineTo(cx, cy + 95 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx - 38 * sc, cy - 68 * sc); ctx.quadraticCurveTo(cx - 38 * sc, cy - 20 * sc, cx, cy - 18 * sc);
          ctx.quadraticCurveTo(cx + 38 * sc, cy - 20 * sc, cx + 38 * sc, cy - 68 * sc); ctx.stroke();
          // Rising bioluminescent bubbles
          for (let b = 0; b < 22; b++) {
            const life = (t * (0.14 + (b % 4) * 0.04) + b / 22) % 1;
            const bx = ((b * 0.618) % 1) * W + Math.sin(t * 1.8 + b) * 14 * sc;
            const by = H * (1.05 - life * 1.15);
            const br = (3 + (b % 5) * 1.8) * sc;
            ctx.strokeStyle = "rgba(153, 246, 228, 0.48)"; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneNoel": {
          // Layered Glowing Minimalist Pine Trees + Twinkling Red/Gold Fairy Lights + Shining Star
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const tx = W * 0.80 + px * 0.3, baseY = H * 0.92;
          ctx.save();
          // Soft snowy hill glow along bottom
          const hill = ctx.createLinearGradient(0, H * 0.80, 0, H);
          hill.addColorStop(0, "rgba(186, 230, 253, 0)"); hill.addColorStop(1, "rgba(186, 230, 253, 0.16)");
          ctx.fillStyle = hill; ctx.fillRect(0, H * 0.80, W, H * 0.20);
          // Glowing vector Christmas tree (4 crisp layered tiers)
          radialBloom(ctx, tx, baseY - 140 * sc, 175 * sc, "rgba(250, 204, 21, 0.14)");
          for (let tier = 0; tier < 4; tier++) {
            const tw = (128 - tier * 24) * sc;
            const ty = baseY - (28 + tier * 52) * sc;
            const th = (76 - tier * 6) * sc;
            ctx.fillStyle = tier % 2 === 0 ? "rgba(6, 78, 59, 0.72)" : "rgba(4, 120, 87, 0.68)";
            ctx.strokeStyle = "rgba(52, 211, 153, 0.45)"; ctx.lineWidth = 1.6 * sc;
            ctx.beginPath(); ctx.moveTo(tx, ty - th); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx - tw, ty); ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
          // Shining star topper
          const starY = baseY - 252 * sc;
          radialBloom(ctx, tx, starY, 34 * sc, "rgba(254, 240, 138, 0.55)");
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr = (i % 2 === 0 ? 15 : 6.5) * sc * (0.92 + 0.08 * Math.sin(t * 4));
            i === 0 ? ctx.moveTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr) : ctx.lineTo(tx + Math.cos(a) * rr, starY + Math.sin(a) * rr);
          }
          ctx.closePath(); ctx.fill();
          // Twinkling colorful fairy lights draped across tree
          const lCols = ["#facc15", "#f87171", "#38bdf8", "#fde68a", "#4ade80"];
          for (let i = 0; i < 18; i++) {
            const prog = i / 18;
            const ly = baseY - (36 + prog * 195) * sc;
            const spread = (1 - prog * 0.82) * 96 * sc;
            const lx = tx + Math.sin(i * 2.1) * spread;
            const twk = 0.45 + 0.55 * Math.sin(t * 3.6 + i * 1.4);
            ctx.fillStyle = lCols[i % lCols.length];
            ctx.globalAlpha = twk;
            ctx.beginPath(); ctx.arc(lx, ly, (3.2 + twk * 1.8) * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.globalAlpha = 1;
          ctx.restore();
          break;
        }
        case "sceneTetMai": {
          // Graceful Sweeping Hoa Mai Branch + Glowing 5-Petal Golden Blossoms + Swaying Red Lanterns (Zero Mandala!)
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Curved dark golden-brown branch from upper-right corner
          ctx.strokeStyle = "rgba(180, 110, 45, 0.72)"; ctx.lineWidth = 4.2 * sc; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(W, H * 0.06); ctx.bezierCurveTo(W * 0.82, H * 0.12, W * 0.70, H * 0.26, W * 0.56, H * 0.22); ctx.stroke();
          ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.moveTo(W * 0.80, H * 0.14); ctx.quadraticCurveTo(W * 0.76, H * 0.30, W * 0.66, H * 0.38); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(W * 0.90, H * 0.10); ctx.quadraticCurveTo(W * 0.88, H * 0.26, W * 0.95, H * 0.36); ctx.stroke();
          // 9 Glowing 5-petal golden hoa mai flowers gently swaying
          const flowers = [[0.92,0.11,13],[0.82,0.15,15],[0.73,0.22,14],[0.64,0.23,11],[0.57,0.22,10],[0.74,0.31,12],[0.67,0.37,11],[0.88,0.22,13],[0.94,0.34,11]];
          for (let i = 0; i < flowers.length; i++) {
            const [fx, fy, fr] = flowers[i];
            const bx = W * fx + Math.sin(t * 1.4 + i) * 3 * sc;
            const by = H * fy + Math.cos(t * 1.1 + i) * 2.5 * sc;
            const r = fr * sc;
            radialBloom(ctx, bx, by, r * 2.4, "rgba(250, 204, 21, 0.22)");
            ctx.fillStyle = "#facc15";
            for (let p = 0; p < 5; p++) {
              const a = (p / 5) * Math.PI * 2 + t * 0.12 + i;
              ctx.beginPath(); ctx.arc(bx + Math.cos(a) * r * 0.55, by + Math.sin(a) * r * 0.55, r * 0.45, 0, Math.PI * 2); ctx.fill();
            }
            ctx.fillStyle = "#b45309";
            ctx.beginPath(); ctx.arc(bx, by, r * 0.22, 0, Math.PI * 2); ctx.fill();
          }
          // 2 Swaying glowing red Tet silk lanterns hanging gracefully
          for (let l = 0; l < 2; l++) {
            const lx = W * (0.86 + l * 0.08) + Math.sin(t * 1.3 + l * 1.6) * 7 * sc;
            const ly = H * (0.28 + l * 0.10);
            ctx.strokeStyle = "rgba(250, 204, 21, 0.6)"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(W * (0.86 + l * 0.08), H * 0.12); ctx.lineTo(lx, ly - 24 * sc); ctx.stroke();
            radialBloom(ctx, lx, ly, 58 * sc, "rgba(239, 68, 68, 0.28)");
            ctx.fillStyle = "rgba(220, 38, 38, 0.85)";
            ctx.strokeStyle = "rgba(250, 204, 21, 0.82)"; ctx.lineWidth = 1.8 * sc;
            ctx.beginPath(); ctx.ellipse(lx, ly, 18 * sc, 24 * sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(lx, ly + 24 * sc); ctx.lineTo(lx, ly + 42 * sc); ctx.stroke();
          }
          ctx.restore();
          break;
        }
        case "sceneMidAutumn": {
          // Glowing Full Moon + Swaying Star Lanterns (Đèn Ông Sao) + Flowing Golden Dragon Ribbon + Sky Lanterns
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const mx = W * 0.72 + px * 0.25, my = H * 0.24 + py * 0.25, mr = 50 * sc;
          ctx.save();
          // Full moon
          radialBloom(ctx, mx, my, mr * 3.8, "rgba(251, 191, 36, 0.24)");
          ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Flowing luminous golden dragon energy ribbon along lower-right
          ctx.save();
          for (let k = 0; k < 2; k++) {
            ctx.strokeStyle = k === 0 ? "rgba(251, 191, 36, 0.55)" : "rgba(239, 68, 68, 0.45)";
            ctx.lineWidth = (5.5 - k * 2.5) * sc; ctx.lineCap = "round";
            ctx.beginPath();
            for (let s = 0; s <= 24; s++) {
              const p = s / 24;
              const x = W * (0.42 + p * 0.56);
              const y = H * 0.82 + Math.sin(p * 6.5 - t * 2.2 + k * 0.6) * 28 * sc - p * 36 * sc;
              s === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
          ctx.restore();
          // 2 Glowing 5-point Star Lanterns (Đèn Ông Sao) swaying in top corners
          const stars = [[0.14, 0.22, 30], [0.89, 0.26, 26]];
          for (let s = 0; s < stars.length; s++) {
            const [sx0, sy0, sr] = stars[s];
            const sx = W * sx0 + Math.sin(t * 1.4 + s * 2) * 8 * sc;
            const sy = H * sy0;
            ctx.strokeStyle = "rgba(251, 191, 36, 0.55)"; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(W * sx0, 0); ctx.lineTo(sx, sy - sr * sc); ctx.stroke();
            radialBloom(ctx, sx, sy, sr * 2.5 * sc, "rgba(249, 115, 22, 0.28)");
            ctx.strokeStyle = "#facc15"; ctx.fillStyle = "rgba(239, 68, 68, 0.72)"; ctx.lineWidth = 2.2 * sc;
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const a = -Math.PI / 2 + (i * Math.PI) / 5 + Math.sin(t * 1.4 + s) * 0.12;
              const rr = (i % 2 === 0 ? sr : sr * 0.42) * sc;
              i === 0 ? ctx.moveTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr) : ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
            }
            ctx.closePath(); ctx.fill(); ctx.stroke();
          }
          // Floating sky lanterns drifting upward
          for (let i = 0; i < 9; i++) {
            const life = (t * (0.045 + (i % 3) * 0.015) + i / 9) % 1;
            const lx = ((i * 0.37 + 0.08) % 0.88) * W + Math.sin(t * 1.1 + i * 2) * 14 * sc;
            const ly = H * (1.06 - life * 1.16);
            const sz = (7 + (i % 3) * 3) * sc;
            radialBloom(ctx, lx, ly, sz * 2.6, "rgba(251, 146, 60, 0.25)");
            ctx.fillStyle = "rgba(253, 186, 116, 0.85)";
            ctx.fillRect(lx - sz * 0.55, ly - sz * 0.7, sz * 1.1, sz * 1.4);
          }
          ctx.restore();
          break;
        }
        case "sceneHalloween": {
          // Orange Full Moon + Flying Witch Silhouette + Carved Flickering Pumpkins + Floating Ghosts + Corner Spiderweb
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const mx = W * 0.20 + px * 0.2, my = H * 0.24 + py * 0.2, mr = 54 * sc;
          ctx.save();
          // Glowing spooky orange-purple moon
          radialBloom(ctx, mx, my, mr * 3.6, "rgba(249, 115, 22, 0.26)");
          ctx.fillStyle = "#fb923c"; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          // Flying witch silhouette gliding smoothly across the moon
          const wx = ((t * 48) % (W + 160)) - 80;
          const wy = H * 0.24 + Math.sin(t * 2.1) * 14 * sc;
          ctx.save(); ctx.translate(wx, wy);
          ctx.fillStyle = "#09040f"; ctx.strokeStyle = "#09040f"; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.moveTo(-34 * sc, 6 * sc); ctx.lineTo(32 * sc, -4 * sc); ctx.stroke(); // broom
          ctx.beginPath(); ctx.moveTo(-12 * sc, 2 * sc); ctx.lineTo(-2 * sc, -24 * sc); ctx.lineTo(10 * sc, 0); ctx.closePath(); ctx.fill(); // cloak + hat
          ctx.restore();
          // Delicate corner spiderweb + bobbing spider in top-right
          const webX = W, webY = 0, webR = 145 * sc;
          ctx.strokeStyle = "rgba(192, 132, 252, 0.28)"; ctx.lineWidth = 1.2 * sc;
          for (let s = 0; s < 6; s++) {
            const a = Math.PI * 0.5 + (s / 5) * Math.PI * 0.5;
            ctx.beginPath(); ctx.moveTo(webX, webY); ctx.lineTo(webX + Math.cos(a) * webR, webY + Math.sin(a) * webR); ctx.stroke();
          }
          for (let r = 1; r <= 4; r++) {
            ctx.beginPath(); ctx.arc(webX, webY, (r / 4) * webR, Math.PI * 0.5, Math.PI); ctx.stroke();
          }
          const spY = 90 * sc + Math.sin(t * 2.4) * 18 * sc;
          ctx.beginPath(); ctx.moveTo(W - 68 * sc, 0); ctx.lineTo(W - 68 * sc, spY); ctx.stroke();
          ctx.fillStyle = "#c084fc"; ctx.beginPath(); ctx.arc(W - 68 * sc, spY, 5.5 * sc, 0, Math.PI * 2); ctx.fill();
          // 2 Floating translucent ghosts
          for (let g = 0; g < 2; g++) {
            const gx = W * (0.14 + g * 0.72) + Math.sin(t * 1.3 + g * 2.4) * 18 * sc;
            const gy = H * (0.56 - g * 0.08) + Math.cos(t * 1.8 + g) * 14 * sc;
            ctx.fillStyle = "rgba(226, 232, 240, 0.20)";
            ctx.beginPath(); ctx.arc(gx, gy, 15 * sc, Math.PI, 0); ctx.lineTo(gx + 15 * sc, gy + 24 * sc); ctx.lineTo(gx - 15 * sc, gy + 24 * sc); ctx.closePath(); ctx.fill();
            ctx.fillStyle = "#09040f";
            ctx.beginPath(); ctx.arc(gx - 5 * sc, gy - 2 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.arc(gx + 5 * sc, gy - 2 * sc, 2.4 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // Glowing carved Jack-o'-lantern pumpkin at bottom-right
          const px0 = W * 0.84, py0 = H * 0.87, pr = 34 * sc;
          const flick = 0.82 + 0.18 * Math.sin(t * 7.5);
          radialBloom(ctx, px0, py0, pr * 2.8 * flick, "rgba(249, 115, 22, 0.30)");
          ctx.fillStyle = "#ea580c"; ctx.beginPath(); ctx.ellipse(px0, py0, pr * 1.18, pr * 0.92, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(254, 240, 138, ${flick.toFixed(2)})`;
          // Carved triangle eyes & grinning mouth
          ctx.beginPath(); ctx.moveTo(px0 - 15 * sc, py0 - 4 * sc); ctx.lineTo(px0 - 7 * sc, py0 - 14 * sc); ctx.lineTo(px0 - 3 * sc, py0 - 4 * sc); ctx.fill();
          ctx.beginPath(); ctx.moveTo(px0 + 15 * sc, py0 - 4 * sc); ctx.lineTo(px0 + 7 * sc, py0 - 14 * sc); ctx.lineTo(px0 + 3 * sc, py0 - 4 * sc); ctx.fill();
          ctx.beginPath(); ctx.arc(px0, py0 + 4 * sc, 16 * sc, 0.15, Math.PI - 0.15); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneRainyCafe": {
          // Cozy Lit Cafe Awning with Warm Edison String Bulbs + Minimalist Wooden Table & Hot Steaming Coffee Cup
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // Warm cafe awning top edge + hanging Edison fairy lights
          ctx.fillStyle = "rgba(41, 24, 14, 0.78)";
          ctx.fillRect(0, 0, W, 24 * sc);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.40)"; ctx.lineWidth = 1.6 * sc;
          ctx.beginPath();
          for (let i = 0; i <= 10; i++) {
            const x = (i / 10) * W;
            const y = 22 * sc + Math.abs(Math.sin((i / 10) * Math.PI * 3)) * 18 * sc;
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.stroke();
          for (let i = 1; i < 10; i++) {
            const bx = (i / 10) * W;
            const by = 24 * sc + Math.abs(Math.sin((i / 10) * Math.PI * 3)) * 18 * sc;
            const glow = 0.8 + 0.2 * Math.sin(t * 2.2 + i * 1.3);
            radialBloom(ctx, bx, by, 34 * sc * glow, "rgba(251, 191, 36, 0.26)");
            ctx.fillStyle = "#fef08a"; ctx.beginPath(); ctx.arc(bx, by, 3.8 * sc, 0, Math.PI * 2); ctx.fill();
          }
          // Subtle wooden counter edge & sleek hot coffee cup at lower-right
          ctx.fillStyle = "rgba(45, 27, 16, 0.72)";
          ctx.fillRect(0, H * 0.88, W, H * 0.12);
          ctx.strokeStyle = "rgba(245, 158, 11, 0.24)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(0, H * 0.88); ctx.lineTo(W, H * 0.88); ctx.stroke();
          const cx = W * 0.82, cy = H * 0.84;
          radialBloom(ctx, cx, cy - 10 * sc, 72 * sc, "rgba(245, 158, 11, 0.18)");
          ctx.fillStyle = "#d6b89c"; ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - 24 * sc, cy - 28 * sc, 48 * sc, 36 * sc, [4, 4, 14, 14]) : ctx.rect(cx - 24 * sc, cy - 28 * sc, 48 * sc, 36 * sc);
          ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(cx + 24 * sc, cy - 10 * sc, 11 * sc, -Math.PI / 2, Math.PI / 2); ctx.stroke();
          ctx.fillStyle = "#92400e"; ctx.beginPath(); ctx.ellipse(cx, cy + 10 * sc, 34 * sc, 6 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          break;
        }
        case "sceneGamingRgb": {
          // Cyberpunk OLED Perspective RGB Grid + Glowing Vector Gaming Icons (Controller, Headset, Crosshair, D-Pad)
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          const hue = (t * 36) % 360;
          ctx.save();
          // Animated neon perspective synthwave/esports grid along bottom
          const horY = H * 0.74;
          ctx.strokeStyle = `hsla(${hue}, 90%, 62%, 0.20)`; ctx.lineWidth = 1.2;
          for (let i = -8; i <= 8; i++) {
            ctx.beginPath(); ctx.moveTo(W * 0.5 + i * 28 * sc, horY); ctx.lineTo(W * 0.5 + i * 165 * sc, H); ctx.stroke();
          }
          for (let r = 0; r < 6; r++) {
            const p = ((r / 6) + (t * 0.22) % (1 / 6));
            const y = horY + p * p * (H - horY);
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
          }
          // Glowing neon RGB corner circuit frame
          ctx.strokeStyle = `hsla(${(hue + 180) % 360}, 95%, 60%, 0.45)`; ctx.lineWidth = 2.4 * sc;
          ctx.strokeRect(14 * sc, 14 * sc, W - 28 * sc, H - 28 * sc);
          // Vector Gamepad Icon (bottom-left) + Crosshair Reticle (top-right) + Headset Arc (top-left)
          const gx = W * 0.14, gy = H * 0.72 + Math.sin(t * 2) * 6 * sc;
          ctx.strokeStyle = `hsla(${hue}, 95%, 65%, 0.80)`; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(gx - 38 * sc, gy - 20 * sc, 76 * sc, 40 * sc, 18 * sc) : ctx.rect(gx - 38 * sc, gy - 20 * sc, 76 * sc, 40 * sc); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(gx - 22 * sc, gy); ctx.lineTo(gx - 10 * sc, gy); ctx.moveTo(gx - 16 * sc, gy - 6 * sc); ctx.lineTo(gx - 16 * sc, gy + 6 * sc); ctx.stroke();
          ctx.fillStyle = `hsla(${(hue + 120) % 360}, 95%, 65%, 0.9)`;
          ctx.beginPath(); ctx.arc(gx + 14 * sc, gy - 5 * sc, 3.2 * sc, 0, Math.PI * 2); ctx.arc(gx + 22 * sc, gy + 3 * sc, 3.2 * sc, 0, Math.PI * 2); ctx.fill();
          // Rotating FPS Crosshair Reticle (top-right)
          const rx = W * 0.86, ry = H * 0.26;
          ctx.save(); ctx.translate(rx, ry); ctx.rotate(t * 0.55);
          ctx.strokeStyle = `hsla(${(hue + 160) % 360}, 95%, 65%, 0.78)`; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(0, 0, 24 * sc, 0, Math.PI * 2); ctx.stroke();
          for (let a = 0; a < 4; a++) {
            const ang = (a * Math.PI) / 2;
            ctx.beginPath(); ctx.moveTo(Math.cos(ang) * 14 * sc, Math.sin(ang) * 14 * sc); ctx.lineTo(Math.cos(ang) * 34 * sc, Math.sin(ang) * 34 * sc); ctx.stroke();
          }
          ctx.restore();
          // Vector Headset (top-left)
          const hx = W * 0.14, hy = H * 0.26 + Math.cos(t * 1.8) * 5 * sc;
          ctx.strokeStyle = `hsla(${(hue + 60) % 360}, 95%, 65%, 0.78)`; ctx.lineWidth = 2.6 * sc;
          ctx.beginPath(); ctx.arc(hx, hy, 22 * sc, Math.PI, 0); ctx.stroke();
          ctx.strokeRect(hx - 27 * sc, hy - 2 * sc, 10 * sc, 20 * sc);
          ctx.strokeRect(hx + 17 * sc, hy - 2 * sc, 10 * sc, 20 * sc);
          ctx.restore();
          break;
        }
        case "sceneBoba2d": {
          // Clean 2D Animated Layered Caramel Milk-Tea Waves + Translucent Ice Cubes (Paired with bobaPearls!)
          const sc = Math.max(0.45, Math.min(1.25, minDim / 680));
          ctx.save();
          // 3 Smoothly undulating warm caramel/brown-sugar liquid waves along the bottom
          const waves = [
            { y: 0.76, amp: 14, freq: 0.006, spd: 0.9, col: "rgba(180, 120, 65, 0.34)" },
            { y: 0.83, amp: 12, freq: 0.008, spd: -1.1, col: "rgba(146, 86, 40, 0.45)" },
            { y: 0.90, amp: 9, freq: 0.010, spd: 1.4, col: "rgba(96, 52, 22, 0.62)" }
          ];
          for (const wv of waves) {
            ctx.fillStyle = wv.col;
            ctx.beginPath();
            ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 24) {
              const y = H * wv.y + Math.sin(x * wv.freq + t * wv.spd) * wv.amp * sc;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
          // 3 Gently bobbing translucent 2D ice cubes
          const cubes = [[0.18, 0.78, 28], [0.52, 0.83, 24], [0.84, 0.77, 30]];
          for (let i = 0; i < cubes.length; i++) {
            const [cx0, cy0, sz] = cubes[i];
            const cx = W * cx0 + Math.sin(t * 0.9 + i * 2) * 8 * sc;
            const cy = H * cy0 + Math.cos(t * 1.3 + i) * 7 * sc;
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 0.8 + i) * 0.18);
            ctx.fillStyle = "rgba(255, 250, 240, 0.22)";
            ctx.strokeStyle = "rgba(255, 250, 240, 0.55)"; ctx.lineWidth = 1.6 * sc;
            const s = sz * sc;
            ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-s * 0.5, -s * 0.5, s, s, 6 * sc) : ctx.rect(-s * 0.5, -s * 0.5, s, s);
            ctx.fill(); ctx.stroke();
            ctx.restore();
          }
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
            const p = pool[i]; p.x = (p.x + p.vx * s.speed) % 1; p.y = (p.y + p.vy * s.speed) % 1;
            const sz = p.sz * scaleP;
            ctx.save(); ctx.translate(p.x * W + Math.sin(t * 1.35 + p.p) * (W * 0.014), p.y * H); ctx.rotate(t * 1.15 + p.p); ctx.scale(1, 0.48 + 0.52 * Math.abs(Math.sin(t * 1.9 + p.p)));
            ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(-sz, 0); ctx.quadraticCurveTo(0, -sz * 0.85, sz, -sz * 0.2); ctx.lineTo(sz * 0.65, 0); ctx.lineTo(sz, sz * 0.2); ctx.quadraticCurveTo(0, sz * 0.85, -sz, 0); ctx.closePath(); ctx.fill(); ctx.restore();
          }
          break;
        }
        default: {
          const scaleR = Math.max(0.65, Math.min(1.15, minDim / 900)), speedMult = l.speedMult ?? 1, edgeOnly = l.edgeOnly !== false;
          for (let i = 0; i < pool.length; i++) {
            const p = pool[i]; p.x = (p.x + p.vx * s.speed * speedMult + 1) % 1; p.y = (p.y + p.vy * s.speed * speedMult + 1) % 1;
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
