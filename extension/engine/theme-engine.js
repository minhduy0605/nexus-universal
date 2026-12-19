/* N.E.X.U.S. // Universal - 42-Layer Declarative Canvas Theme Engine
 * Offscreen static background cache, 24fps cap, 0.65x internal resolution,
 * automatic pause on document.hidden, zero eval / zero innerHTML.
 */
(function (global) {
  "use strict";

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
  }

  function fillGrad(ctx, W, H, top, bot, mid) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    if (mid) g.addColorStop(0.5, mid);
    g.addColorStop(1, bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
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
      ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * maxR, Math.sin(a) * maxR);
    }
    for (let r = 1; r <= rings; r++) {
      const rad = (r / rings) * maxR;
      for (let i = 0; i < spokes; i++) {
        const a1 = (i / spokes) * Math.PI * 2, a2 = ((i + 1) / spokes) * Math.PI * 2, midA = (a1 + a2) * 0.5;
        ctx.moveTo(Math.cos(a1) * rad, Math.sin(a1) * rad);
        ctx.quadraticCurveTo(Math.cos(midA) * rad * 0.87, Math.sin(midA) * rad * 0.87, Math.cos(a2) * rad, Math.sin(a2) * rad);
      }
    }
    ctx.stroke();
    if (pulseR > 0) {
      const pCol = pulseColor || strokeStyle;
      ctx.strokeStyle = pCol; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, pulseR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pCol;
      const nodeR = Math.max(1.5, Math.min(2.5, maxR / 170));
      for (let i = 0; i < spokes; i += 2) {
        const a = (i / spokes) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * pulseR, Math.sin(a) * pulseR, nodeR, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  function drawLightningArc(ctx, x1, y1, x2, y2, segs, jitter, color, width, branch = false) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1);
    let bx = x1, by = y1;
    for (let i = 1; i < segs; i++) {
      const k = i / segs;
      const nx = x1 + (x2 - x1) * k + (Math.random() - 0.5) * jitter;
      const ny = y1 + (y2 - y1) * k + (Math.random() - 0.5) * jitter;
      ctx.lineTo(nx, ny);
      if (branch && i === Math.floor(segs * 0.5)) { bx = nx; by = ny; }
    }
    ctx.lineTo(x2, y2); ctx.stroke();
    if (branch) {
      ctx.lineWidth = width * 0.55; ctx.beginPath(); ctx.moveTo(bx, by);
      const span = jitter * 4.5, ex = bx + (Math.random() - 0.5) * span, ey = by + (Math.random() - 0.5) * span;
      ctx.lineTo((bx + ex) * 0.5 + (Math.random() - 0.5) * jitter, (by + ey) * 0.5 + (Math.random() - 0.5) * jitter);
      ctx.lineTo(ex, ey); ctx.stroke();
    }
    ctx.restore();
  }
  function drawHexGridEdges(ctx, W, H, rgb, t, edgeFrac = 0.30, maxAlpha = 0.14) {
    const size = clampNum(Math.min(W, H) * 0.045, 16, 44, 32), dx = size * 1.5, dy = size * Math.sqrt(3);
    ctx.save(); ctx.lineWidth = 1;
    for (let col = 0; col <= Math.ceil(W / dx) + 1; col++) {
      const px = col * dx, edgeFactor = Math.max(0, 1 - Math.min(px, W - px) / (W * edgeFrac));
      if (edgeFactor <= 0.05) continue;
      for (let row = 0; row <= Math.ceil(H / dy) + 1; row++) {
        const py = row * dy + (col % 2 ? dy * 0.5 : 0);
        const pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.5 + col * 0.65 + row * 0.5));
        ctx.strokeStyle = `rgba(${rgb}, ${(pulse * edgeFactor * maxAlpha).toFixed(3)})`;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2, hx = px + Math.cos(ang) * (size * 0.84), hy = py + Math.sin(ang) * (size * 0.84);
          if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
        }
        ctx.closePath(); ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drawHalftoneCorner(ctx, cx, cy, rgb, rMax, t) {
    if (rMax <= 4) return;
    ctx.save(); ctx.fillStyle = `rgba(${rgb}, 0.18)`;
    const step = Math.max(10, Math.round(rMax / 12)), dotMax = Math.max(2.1, rMax / 64);
    for (let y = -rMax; y <= rMax; y += step) {
      for (let x = -rMax; x <= rMax; x += step) {
        const d = Math.hypot(x, y);
        if (d > rMax) continue;
        const rad = Math.max(0.6, (1 - d / rMax) * dotMax * (0.75 + 0.25 * Math.sin(t * 2 + d * 0.03)));
        ctx.beginPath(); ctx.arc(cx + x, cy + y, rad, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function mountDeclarativeTheme(canvas, ctx, spec, opts = {}) {
    const layers = Array.isArray(spec.layers) ? spec.layers : [];
    const bg = spec.bg || ["#030713", "#071024", "#040a18"];
    const blooms = Array.isArray(spec.blooms) ? spec.blooms : [];
    const vigRgb = spec.vignetteRgb || spec.accentRgb || "0, 229, 255";
    const vigAlpha = spec.vignetteAlpha ?? 0.12;

    const pools = layers.map((layer) => {
      const count = clampNum(layer.count ?? 30, 1, 160, 30);
      switch (layer.type) {
        case "sparks":
        case "fireflies":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0005, vy: (Math.random() - 0.5) * 0.0005, r: (layer.minR ?? 0.9) + Math.random() * (layer.maxR ?? 2.1), p: Math.random() * Math.PI * 2 }));
        case "stars":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random() * (layer.maxY ?? 1), s: 0.6 + Math.random() * 1.6, p: Math.random() * Math.PI * 2, c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "#ffffff" }));
        case "rain":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random(), y: Math.random(), lenFrac: 0.018 + Math.random() * 0.034, sp: 0.011 + Math.random() * 0.016, depth: i % 2 === 0 ? 1 : 0.6, c: layer.colors ? layer.colors[i % layer.colors.length] : "rgba(228,228,231,0.34)" }));
        case "petals":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), vx: 0.00065 + Math.random() * 0.0008, vy: 0.00048 + Math.random() * 0.0008, sz: 4.2 + Math.random() * 4.5, p: Math.random() * Math.PI * 2, c: layer.colors ? layer.colors[Math.floor(Math.random() * layer.colors.length)] : "rgba(251,113,133,0.72)" }));
        case "speedLines":
          return Array.from({ length: count }, (_, i) => ({ side: i % 2, x: Math.random(), y: Math.random(), lenFrac: 0.04 + Math.random() * 0.09, sp: 0.018 + Math.random() * 0.026, w: 0.8 + Math.random() * 1.4, a: 0.16 + Math.random() * 0.34 }));
        case "koi":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random(), y: i < 2 ? 0.14 + i * 0.13 : 0.68 + (i - 2) * 0.11, vx: (i % 2 ? -1 : 1) * (0.00048 + Math.random() * 0.00038), sz: 0.82 + Math.random() * 0.42, phase: i * 1.45, hue: i % 2 ? "#fb923c" : "#f8fafc", spot: i % 2 ? "#fff7ed" : "#ef4444" }));
        case "jellyfish":
          return Array.from({ length: count }, (_, i) => ({ x: i % 2 === 0 ? 0.09 + i * 0.055 : 0.78 + (i % 2) * 0.11, y: 0.24 + (i % 3) * 0.25, sz: 0.74 + Math.random() * 0.44, p: i * 1.7, c: i % 2 ? "#f472b6" : "#38bdf8" }));
        case "shoots":
          return Array.from({ length: count }, (_, i) => ({ x: Math.random() * 0.72, y: Math.random() * 0.34, life: i * 1.65 }));
        case "grain":
          return Array.from({ length: count }, () => ({ x: Math.random(), y: Math.random(), a: 0.04 + Math.random() * 0.08 }));
        case "gwenDecor":
          return Array.from({ length: 14 }, (_, i) => ({ x: i % 2 === 0 ? 0.04 + Math.random() * 0.22 : 0.74 + Math.random() * 0.22, y: Math.random(), rFrac: 0.03 + Math.random() * 0.055, p: Math.random() * Math.PI * 2, c: i % 3 === 0 ? "255, 46, 147" : (i % 3 === 1 ? "34, 211, 238" : "248, 250, 252") }));
        default:
          return null;
      }
    });

    const s = { W: 1, H: 1, time: 0, lastTs: 0, speed: clampNum(opts.speed ?? 1, 0.2, 2.5, 1), dim: clampNum(opts.dim ?? 40, 0, 85, 40), mouseX: 0, mouseY: 0, targetMouseX: 0, targetMouseY: 0, tingBurst: 0, paused: false, unmounted: false };
    let rafId = null;

    const bgCache = document.createElement("canvas");
    const bgCtx = bgCache.getContext("2d", { alpha: false });
    function rebuildBgCache() {
      if (!bgCtx || s.W < 1 || s.H < 1) return;
      bgCache.width = s.W; bgCache.height = s.H;
      fillGrad(bgCtx, s.W, s.H, bg[0], bg[1] || bg[0], bg[2]);
      for (let i = 0; i < blooms.length; i++) {
        const b = blooms[i];
        radialBloom(bgCtx, (b.x ?? 0.5) * s.W, (b.y ?? 0.5) * s.H, (b.r ?? 0.4) * s.W, b.color);
      }
      if (vigAlpha > 0) drawEdgeVignette(bgCtx, s.W, s.H, vigRgb, vigAlpha);
    }

    function syncSize() {
      if (s.unmounted) return;
      const scale = 0.65;
      s.W = Math.max(1, Math.round((window.innerWidth || 1280) * scale));
      s.H = Math.max(1, Math.round((window.innerHeight || 720) * scale));
      if (canvas.width !== s.W) canvas.width = s.W;
      if (canvas.height !== s.H) canvas.height = s.H;
      rebuildBgCache();
    }
    syncSize();
    window.addEventListener("resize", syncSize, { passive: true });

    function renderFrame() {
      const { W, H, time: t } = s;
      const minDim = Math.min(W, H), maxR = Math.hypot(W, H) * 0.56;
      const px = s.mouseX * W * 0.012, py = s.mouseY * H * 0.012;

      if (bgCache.width === W && bgCache.height === H) {
        ctx.drawImage(bgCache, 0, 0);
      } else {
        fillGrad(ctx, W, H, bg[0], bg[1] || bg[0], bg[2]);
      }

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
            for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? "rgba(59,130,246,0.42)" : "rgba(244,63,94,0.38)"; ctx.fillRect(pad + i * bgap, H - pad - bh, bw, bh); }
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
              const rad = ((t * maxP * 0.1 + i * (maxP * 0.25)) % maxP), alpha = Math.max(0, 1 - rad / maxP) * 0.26;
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
          case "clouds": {
            const span = W + W * 0.44;
            for (let i = 0; i < (l.count ?? 8); i++) {
              const cx2 = ((i * (W * 0.22) + t * (W * 0.014 + (i % 3) * (W * 0.004))) % span) - W * 0.22;
              const cy2 = H * (0.14 + (i % 4) * 0.22) + py * 0.3, rad = Math.max(36, minDim * (0.14 + (i % 3) * 0.04));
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
      if (s.lastTs && ts - s.lastTs < 40) { rafId = requestAnimationFrame(tick); return; }
      const dt = s.lastTs ? clampNum((ts - s.lastTs) / 1000, 0.001, 0.08, 0.042) : 0.042;
      s.lastTs = ts; s.time += dt * s.speed;
      s.mouseX += (s.targetMouseX - s.mouseX) * 0.08; s.mouseY += (s.targetMouseY - s.mouseY) * 0.08;
      if (s.tingBurst > 0.004) s.tingBurst *= Math.pow(0.06, dt); else s.tingBurst = 0;

      ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; renderFrame(); ctx.restore();
      const dimA = clampNum(s.dim, 0, 80, 18) / 100;
      if (dimA > 0.004) { ctx.fillStyle = `rgba(4,6,14,${dimA.toFixed(3)})`; ctx.fillRect(0, 0, s.W, s.H); }
      if (!s.unmounted && !s.paused) rafId = requestAnimationFrame(tick);
    }

    function unmount() {
      if (s.unmounted) return; s.unmounted = true; s.paused = true;
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
      window.removeEventListener("resize", syncSize);
      try { ctx.clearRect(0, 0, s.W, s.H); bgCache.width = 0; bgCache.height = 0; } catch {}
    }
    unmount.pause = () => { if (!s.unmounted && !s.paused) { s.paused = true; if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; } } };
    unmount.resume = () => { if (!s.unmounted && s.paused) { s.paused = false; s.lastTs = 0; rafId = requestAnimationFrame(tick); } };
    unmount.setDim = (d) => { s.dim = clampNum(d, 0, 80, 18); };
    unmount.setSpeed = (sp) => { s.speed = clampNum(sp, 0.25, 3, 1); };
    unmount.setPointer = (x, y, b = 0) => { s.targetMouseX = x; s.targetMouseY = y; if (b > 0) s.tingBurst = Math.min(1, s.tingBurst + b); };

    rafId = requestAnimationFrame(tick);
    return unmount;
  }

  let prevClientX = 0, prevClientY = 0;
  window.addEventListener("mousemove", (e) => {
    if (!activeCanvasUnmount || document.hidden || state.stage !== "hidden") return;
    const dx = e.clientX - prevClientX, dy = e.clientY - prevClientY;
    prevClientX = e.clientX; prevClientY = e.clientY;
    const vel = Math.hypot(dx, dy);
    activeCanvasUnmount.setPointer(
      (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2,
      (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2,
      vel > 28 ? Math.min(1, vel * 0.012) : 0
    );
  }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      activeCanvasUnmount?.pause();
      if (state.activeMode.kind === "video") { try { bgVideoEl.pause(); } catch {} }
    } else if (state.stage === "hidden") {
      activeCanvasUnmount?.resume();
      if (state.activeMode.kind === "video" && bgVideoUrl) { try { bgVideoEl.play().catch(() => {}); } catch {} }
    }
  });


  global.NexusThemeEngine = {
    mount: mountDeclarativeTheme
  };
})(typeof window !== "undefined" ? window : globalThis);
