const reduce = matchMedia("(prefers-reduced-motion: reduce)");

for (const lens of document.querySelectorAll(".specimen")) {
  const ticks = lens.querySelector(".specimen-ticks");
  ticks.innerHTML = Array.from({ length: 72 }, (_, i) => {
    const long = i % 6 === 0;
    return `<line x1="200" y1="${long ? 6 : 10}" x2="200" y2="16" transform="rotate(${i * 5} 200 200)" stroke-width="${long ? 1.1 : 0.6}"/>`;
  }).join("");

  const area = lens.closest("section") || lens;
  area.addEventListener("pointermove", e => {
    if (e.pointerType === "touch" || reduce.matches) return;
    const box = lens.getBoundingClientRect();
    const clamp = n => Math.max(-1, Math.min(1, n));
    lens.style.setProperty("--tilt-x", clamp((e.clientX - box.left - box.width / 2) / (box.width * 1.2)).toFixed(3));
    lens.style.setProperty("--tilt-y", clamp((e.clientY - box.top - box.height / 2) / (box.height * 1.2)).toFixed(3));
  });
  area.addEventListener("pointerleave", () => {
    lens.style.setProperty("--tilt-x", "0");
    lens.style.setProperty("--tilt-y", "0");
  });
}
