import { studies } from "./restoration-art.js?v=39";

const reduce = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("click", e => {
  if (reduce.matches) return;
  const bloom = document.createElement("span");
  bloom.className = "click-bloom";
  bloom.setAttribute("aria-hidden", "true");
  const box = e.detail === 0 ? e.target.getBoundingClientRect() : null;
  bloom.style.left = `${box ? box.left + box.width/2 : e.clientX}px`;
  bloom.style.top = `${box ? box.top + box.height/2 : e.clientY}px`;
  document.body.append(bloom);
  const animation = bloom.animate([
    { transform:"scale(.08) rotate(0deg)", opacity:1 },
    { transform:"scale(.78) rotate(14deg)", opacity:.9, offset:.35 },
    { transform:"scale(1.3) rotate(28deg)", opacity:0 }
  ], { duration:1000, easing:"ease-out" });
  animation.onfinish = animation.oncancel = () => bloom.remove();
}, { capture:true, passive:true });

const query = new URLSearchParams(location.search);
startArt(query.get("lab") === "1");

function startArt(lab) {
  const sections = [...document.querySelectorAll("main > section")];
  const key = el => el.id || "science";
  const defaults = {
    hero: 0, approach: 4, practice: 0, journey: 0, team: 0,
    pipeline: 0, news: 0, contact: 0, science: 9
  };
  let active, origin, tiltTimer;
  const unmounts = new Map();
  const store = "britecyte:art:v10";
  let picks = {};
  if (lab) {
    try { picks = JSON.parse(localStorage.getItem(store)) || {}; } catch {}
  }

  for (const el of sections) {
    const k = key(el);
    if (!studies[picks[k]?.index]) picks[k] = { index: defaults[k] || 0, strength: k === "hero" ? 65 : k === "team" ? 85 : 50 };
    render(el);
    if (k !== "hero") continue;
    el.addEventListener("pointermove", e => {
      if (e.pointerType === "touch" || !pick(el).index) return;
      const box = el.getBoundingClientRect();
      shift(el, 2*(e.clientX-box.left)/box.width-1, 2*(e.clientY-box.top)/box.height-1);
      nudgeCells(el, e.clientX, e.clientY);
    });
    el.addEventListener("pointerleave", () => {
      shift(el);
      el.querySelectorAll(".restore-body").forEach(body => {
        body.style.setProperty("--px", "0px");
        body.style.setProperty("--py", "0px");
      });
    });
  }
  if (!lab) return;
  document.querySelectorAll('a[href^="science.html"], a[href^="index.html"]').forEach(a => {
    const url = new URL(a.href);
    url.searchParams.set("lab","1");
    a.href = url.href;
  });
  const panel = document.createElement("aside");
  panel.className = "art-lab";
  panel.setAttribute("aria-label","Biorestoration art lab");
  panel.innerHTML = `
    <button type="button" class="lab-toggle" aria-expanded="true" aria-controls="lab-tools">Art lab −</button>
    <div id="lab-tools">
      <select aria-label="Preview section">${["hero","approach","purpose","about","practice","journey","team","pipeline","news","contact","science"]
        .map(k => `<option value="${k}">${k[0].toUpperCase()+k.slice(1)}</option>`).join("")}</select>
      <div class="lab-picker">
        <button type="button" aria-label="Previous artwork">←</button>
        <output aria-live="polite"></output>
        <button type="button" aria-label="Next artwork">→</button>
      </div>
      <label>Ink <input type="range" min="5" max="100" aria-label="Artwork intensity"></label>
      <button type="button" class="lab-tilt" aria-pressed="false">Tilt</button>
      <small></small>
    </div>`;
  document.body.append(panel);
  const tools = panel.querySelector("#lab-tools");
  const [toggle, prev, next, tilt] = panel.querySelectorAll("button");
  const select = panel.querySelector("select");
  const ink = panel.querySelector("input");
  const hint = panel.querySelector("small");
  const output = panel.querySelector("output");
  function pick(el) { return picks[key(el)]; }
  function save() {
    try { localStorage.setItem(store, JSON.stringify(picks)); } catch {}
  }
  function render(el) {
    const { index, strength } = pick(el);
    unmounts.get(el)?.();
    unmounts.delete(el);
    el.querySelector(".art-layer")?.remove();
    el.classList.toggle("art-on", index !== 0);
    if (!index) return;
    el.style.setProperty("--ink-level", strength/100);
    const { wide, draw, html, mount, frame = "0 0 600 600" } = studies[index];
    const art = html ? draw()
      : `<svg viewBox="${frame}" preserveAspectRatio="${wide ? "none" : "xMidYMid meet"}" focusable="false">${draw()}</svg>`;
    el.insertAdjacentHTML("afterbegin", `<div class="art-layer${wide ? " art-wide" : ""}" data-study="${draw.name}" aria-hidden="true">${art}</div>`);
    if (mount) unmounts.set(el, mount(el.querySelector(".art-layer"), el));
  }
  function sync() {
    const { index, strength } = pick(active);
    const study = studies[index];
    select.value = key(active);
    output.textContent = `${index} · ${study.name}`;
    ink.value = strength;
    ink.disabled = !index;
    tilt.hidden = !study.tilt || reduce.matches || !("DeviceOrientationEvent" in window);
    hint.textContent = !index ? "No artwork" : reduce.matches || key(active) !== "hero"
      ? study.family : `${study.family} · Move to shift`;
  }
  function nudgeCells(el, clientX, clientY) {
    const svg = el.querySelector(".art-layer svg");
    const cells = svg?.querySelectorAll(".restore-cell");
    if (!cells?.length) return;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const cursor = point.matrixTransform(matrix.inverse());
    cells.forEach(cell => {
      const dx = Number(cell.dataset.x) - cursor.x;
      const dy = Number(cell.dataset.y) - cursor.y;
      const distance = Math.hypot(dx, dy) || 1;
      const push = Math.max(0, 1 - distance / 105);
      const depth = 0.7 + Number(cell.dataset.depth ?? 1) * 0.35;
      cell.querySelector(".restore-body").style.setProperty("--px", `${(dx / distance * push * 38 * depth).toFixed(1)}px`);
      cell.querySelector(".restore-body").style.setProperty("--py", `${(dy / distance * push * 38 * depth).toFixed(1)}px`);
    });
  }
  function shift(el, x = 0, y = 0) {
    if (reduce.matches) return;
    const stage = el.querySelector(".specimen");
    if (stage) {
      stage.style.setProperty("--tilt-x", x.toFixed(3));
      stage.style.setProperty("--tilt-y", y.toFixed(3));
      return;
    }
    const svg = el.querySelector(".art-layer svg");
    if (svg) svg.style.transform = `translate(${x*7}px,${y*5}px)`;
  }
  function track() {
    const current = sections.filter(el => el.getBoundingClientRect().top <= innerHeight*.42).pop() || sections[0];
    if (current === active) return;
    if (active) shift(active);
    active = current;
    sync();
  }
  track();
  window.addEventListener("scroll",track,{passive:true});
  window.addEventListener("resize",track);
  select.onchange = () => {
    const target = sections.find(el => key(el) === select.value);
    if (target) target.scrollIntoView({behavior:"instant"});
    else location.href = select.value === "science" ? "science.html?lab=1" : `index.html?lab=1#${select.value}`;
  };
  function cycle(step) {
    const choice = pick(active);
    choice.index = (choice.index + step + studies.length) % studies.length;
    render(active);
    sync();
    save();
  }
  prev.onclick = () => cycle(-1);
  next.onclick = () => cycle(1);
  ink.oninput = () => {
    pick(active).strength = Number(ink.value);
    active.style.setProperty("--ink-level", ink.value/100);
    save();
  };
  toggle.onclick = () => {
    tools.hidden = !tools.hidden;
    toggle.textContent = tools.hidden ? "Art lab +" : "Art lab −";
    toggle.setAttribute("aria-expanded", String(!tools.hidden));
  };

  function orient({beta, gamma}) {
    if (beta == null || gamma == null) return;
    clearTimeout(tiltTimer);
    origin ??= { beta, gamma };
    const clamp = n => Math.max(-1, Math.min(1,n/24));
    if (studies[pick(active).index].tilt) shift(active, clamp(gamma-origin.gamma), clamp(beta-origin.beta));
  }
  function stopTilt() {
    clearTimeout(tiltTimer);
    window.removeEventListener("deviceorientation",orient);
    origin = null;
    tilt.setAttribute("aria-pressed","false");
    shift(active);
    sync();
  }
  reduce.addEventListener("change",stopTilt);
  tilt.onclick = async () => {
    if (tilt.getAttribute("aria-pressed") === "true") return stopTilt();
    try {
      if (!isSecureContext || (DeviceOrientationEvent.requestPermission &&
          await DeviceOrientationEvent.requestPermission() !== "granted")) throw new Error();
      tilt.setAttribute("aria-pressed","true");
      window.addEventListener("deviceorientation",orient);
      tiltTimer = setTimeout(() => {
        stopTilt();
        hint.textContent = "No tilt signal · Tap to bloom";
      },3500);
    } catch {
      hint.textContent = "Tilt needs HTTPS and motion permission";
    }
  };
}
