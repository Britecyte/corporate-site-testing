const palettes = [
  { light: "#e6f4ea", edge: "#bfe2cc", stroke: "#8fc4a6" },
  { light: "#fde9da", edge: "#f7c9a8", stroke: "#e2a07a" },
  { light: "#fff5ea", edge: "#f1dbc3", stroke: "#d6b090" }
];

function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function layout(w, h) {
  if (w < 720) return { cx: w * 0.76, cy: h * 0.84, R: w * 0.34 };
  if (w < 992) return { cx: w * 0.78, cy: h * 0.68, R: Math.min(w * 0.25, h * 0.28) };
  return { cx: w * 0.72, cy: h * 0.58, R: Math.min(w * 0.17, h * 0.3) };
}

function buildCells({ cx, cy, R }) {
  const rand = seeded(7);
  const cells = [];
  const sizes = [];
  for (let i = 0; i < 46; i++) sizes.push(R * (0.1 + Math.pow(rand(), 1.6) * 0.17));
  sizes.sort((a, b) => b - a);
  for (const r of sizes) {
    for (let tries = 0; tries < 400; tries++) {
      const a = rand() * Math.PI * 2;
      const d = Math.sqrt(rand());
      const wobble = 1 + 0.12 * Math.sin(a * 3 + 1.3);
      const x = cx + Math.cos(a) * d * R * 1.25 * wobble;
      const y = cy + Math.sin(a) * d * R * 0.95 * wobble;
      if (cells.every(c => Math.hypot(c.x - x, c.y - y) > (c.r + r) * 0.94)) {
        cells.push({
          x, y, r,
          palette: palettes[rand() < 0.45 ? 0 : rand() < 0.65 ? 1 : 2],
          nucleus: rand() < 0.35,
          phase: rand() * Math.PI * 2,
          phase2: rand() * Math.PI * 2,
          s: 0, sv: 0, target: 1,
          ox: 0, oy: 0, ovx: 0, ovy: 0,
          born: 0
        });
        break;
      }
    }
  }
  return cells;
}

function vesselPoints({ cx, cy, R }) {
  return [
    [cx - R * 1.9, cy + R * 0.95],
    [cx - R * 0.8, cy + R * 0.35],
    [cx - R * 0.05, cy + R * 0.05],
    [cx + R * 0.7, cy - R * 0.35],
    [cx + R * 1.8, cy - R * 0.9]
  ];
}

function sampleCurve(pts, steps = 120) {
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * (pts.length - 1);
    const k = Math.min(Math.floor(t), pts.length - 2);
    const u = t - k;
    const p0 = pts[Math.max(k - 1, 0)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(k + 2, pts.length - 1)];
    const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
  }
  return out;
}

export function mountCells(layer, section) {
  const canvas = layer.querySelector("canvas");
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let w = 0, h = 0, geo, cells = [], vessel = [];
  let pointer = null;
  let raf = 0, visible = true, last = performance.now(), start = last, nextRenew = 2.4;

  function resize() {
    const box = layer.getBoundingClientRect();
    w = box.width; h = box.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    geo = layout(w, h);
    cells = buildCells(geo);
    vessel = sampleCurve(vesselPoints(geo));
    const [sx, sy] = vessel[0];
    const far = Math.max(...cells.map(c => Math.hypot(c.x - sx, c.y - sy)));
    cells.forEach((c, i) => { c.born = 0.15 + (Math.hypot(c.x - sx, c.y - sy) / far) * 1.6 + (i % 5) * 0.04; });
    start = performance.now();
    if (reduce.matches) { cells.forEach(c => { c.s = 1; }); draw(0); }
  }

  function drawVessel(t) {
    const width = geo.R * 0.06;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    vessel.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = "rgba(228, 142, 98, 0.55)";
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255, 243, 230, 0.7)";
    ctx.lineWidth = width * 0.32;
    ctx.stroke();
    if (!reduce.matches) {
      const p = vessel[Math.floor(((t * 0.11) % 1) * (vessel.length - 1))];
      const glow = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], width * 3.2);
      glow.addColorStop(0, "rgba(255, 250, 240, 0.95)");
      glow.addColorStop(1, "rgba(255, 220, 190, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(p[0], p[1], width * 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCell(c, t) {
    const s = Math.max(c.s, 0);
    if (s < 0.01) return;
    const x = c.x + c.ox, y = c.y + c.oy;
    const r = c.r * s * (1 + 0.022 * Math.sin(t * 0.9 + c.phase));
    const push = Math.min(Math.hypot(c.ox, c.oy) / c.r, 0.6);
    const angle = Math.atan2(c.oy, c.ox);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(1 - push * 0.22, 1 + push * 0.12);
    ctx.rotate(-angle);
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rr = r * (1 + 0.028 * Math.sin(a * 3 + t * 1.2 + c.phase) + 0.018 * Math.sin(a * 5 - t * 0.8 + c.phase2));
      const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r * 1.15);
    g.addColorStop(0, "#fffaf4");
    g.addColorStop(0.55, c.palette.light);
    g.addColorStop(1, c.palette.edge);
    ctx.shadowColor = "rgba(150, 90, 55, 0.14)";
    ctx.shadowBlur = r * 0.5;
    ctx.shadowOffsetY = r * 0.18;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = c.palette.stroke;
    ctx.stroke();
    if (c.nucleus) {
      const n = ctx.createRadialGradient(r * 0.22, r * 0.18, 0, r * 0.22, r * 0.18, r * 0.2);
      n.addColorStop(0, "rgba(246, 168, 110, 0.95)");
      n.addColorStop(1, "rgba(238, 140, 85, 0.75)");
      ctx.fillStyle = n;
      ctx.beginPath();
      ctx.arc(r * 0.22, r * 0.18, r * 0.17, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.42, r * 0.26, r * 0.13, -0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    drawVessel(t);
    for (const c of cells) drawCell(c, t);
  }

  function step(now) {
    const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);
    last = now;
    const t = Math.max(now - start, 0) / 1000;
    if (t > nextRenew) {
      const pick = cells[Math.floor(Math.random() * cells.length)];
      if (pick && pick.target === 1) {
        pick.target = 0;
        setTimeout(() => { pick.target = 1; }, 700);
      }
      nextRenew = t + 2.2 + Math.random() * 1.6;
    }
    for (const c of cells) {
      const goal = t > c.born ? c.target : 0;
      c.sv += ((goal - c.s) * 140 - c.sv * 11) * dt;
      c.s += c.sv * dt;
      let tx = 0, ty = 0;
      if (pointer) {
        const dx = c.x - pointer.x, dy = c.y - pointer.y;
        const d = Math.hypot(dx, dy) || 1;
        const range = geo.R * 0.5 + c.r;
        if (d < range) {
          const f = Math.pow(1 - d / range, 2) * c.r * 0.9;
          tx = (dx / d) * f; ty = (dy / d) * f;
        }
      }
      c.ovx += ((tx - c.ox) * 90 - c.ovx * 10) * dt;
      c.ovy += ((ty - c.oy) * 90 - c.ovy * 10) * dt;
      c.ox += c.ovx * dt;
      c.oy += c.ovy * dt;
    }
    draw(t);
    raf = visible ? requestAnimationFrame(step) : 0;
  }

  function toLocal(e) {
    const box = canvas.getBoundingClientRect();
    return { x: (e.clientX - box.left) * (w / box.width), y: (e.clientY - box.top) * (h / box.height) };
  }
  const onMove = e => { if (e.pointerType !== "touch") pointer = toLocal(e); };
  const onLeave = () => { pointer = null; };
  const onDown = e => {
    const p = toLocal(e);
    for (const c of cells) {
      if (Math.hypot(c.x + c.ox - p.x, c.y + c.oy - p.y) < c.r) c.sv -= 4.5;
    }
  };
  section.addEventListener("pointermove", onMove);
  section.addEventListener("pointerleave", onLeave);
  section.addEventListener("pointerdown", onDown);

  const ro = new ResizeObserver(resize);
  ro.observe(layer);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !raf && !reduce.matches) { last = performance.now(); raf = requestAnimationFrame(step); }
  });
  io.observe(section);
  resize();
  if (!reduce.matches) raf = requestAnimationFrame(step);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    io.disconnect();
    section.removeEventListener("pointermove", onMove);
    section.removeEventListener("pointerleave", onLeave);
    section.removeEventListener("pointerdown", onDown);
  };
}
