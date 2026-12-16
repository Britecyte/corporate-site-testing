import { mountCells } from "./hero-cells.js?v=3";

// Each study uses a 600 × 600 drawing surface.
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
const copper = "var(--copper)", blue = "var(--mineral)", gold = "#ffa352";
const diamond = (x, y, r, fill, opacity = 1) =>
  `<path d="M${x} ${y-r}l${r} ${r} -${r} ${r} -${r} -${r}Z" fill="${fill}" opacity="${opacity}"/>`;
const line = (d, color, width = 1, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" opacity="${opacity}"/>`;

// Paired fans of veins, shared by the original graft and the hero sprig.
const leaf = (x, y, angle, scale, color) => `
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">
    <path d="M0 0 Q-95 -85 0 -180 Q95 -85 0 0" fill="${color}" opacity=".16"/>
    ${repeat(17, i => line(`M0 0 Q${(i - 8) * 12} -85 0 -180`, color, 1.2, .75))}
  </g>`;

function graft() {
  return `${line("M1800 420 C950 490 620 610 404 517 Q320 474 279 405 Q223 297 301 202 C363 135 415 98 416 35", blue, 4)}
    ${line("M279 405 Q160 363 119 270 M274 244 Q239 183 174 148 M344 478 Q433 452 464 341", copper, 2)}
    ${leaf(279,405,-76,1.12,blue)}${leaf(255,319,-36,1.24,blue)}
    ${leaf(265,259,2,1.12,copper)}${leaf(306,198,56,1.05,blue)}
    ${leaf(256,339,62,1.36,copper)}${leaf(318,452,28,.85,blue)}
    ${leaf(408,436,61,.94,blue)}${leaf(404,517,-101,.95,copper)}
    ${leaf(119,270,-45,.48,copper)}${leaf(174,148,-35,.5,blue)}
    ${leaf(464,341,48,.56,blue)}${leaf(416,35,-68,.38,copper)}`;
}

function signal() {
  return repeat(75, i => {
    const x = 41 + i*7;
    const amplitude = 220 * Math.sin(i*Math.PI/74)**2;
    const y = 300 + 42*Math.sin(i/9);
    const height = 9 + amplitude*(.6 + .4*Math.cos(i/3));
    return line(`M${x} ${y-height}v${height*2}`, i<37 ? blue : copper, 3, .83)
      + diamond(x,y-height-12,3,gold);
  });
}

function imprint() {
  return repeat(38, j => repeat(38, i => {
    const x = i*15+20, y = j*15+20;
    const d = Math.hypot(x-300,y-300);
    const wave = Math.cos(d/21 + 2*Math.sin(Math.atan2(y-300,x-300)*3+d/86));
    const r = (4.6+3*wave)*Math.min(1,(280-d)/72);
    return r > .6 ? diamond(x,y,r, x+60*Math.sin(y/65)>295 ? copper : blue, .82) : "";
  }));
}

function fibers() {
  return repeat(64,i => {
    const y = 95+i*6.5;
    return line(`M-80 ${y+105} C165 ${y+185} 127 ${460-i*6} 302 ${280+115*Math.sin(i/18)}
      S500 ${y-235} 705 ${y-80}`, i<32 ? blue : copper, 1.5,.8);
  });
}

function frond() {
  return `<g transform="rotate(34 300 300)">
    ${line("M300 580 Q260 320 300 24", blue, 3)}
    ${repeat(32, i => {
      const t = (i+1)/34;
      const y = 24 + 556*t;
      const x = 300 - 80*t*(1-t);
      const w = 184*Math.sin(Math.PI*t);
      return [-1,1].map(side => `<path transform="translate(${x} ${y}) scale(${side} 1)"
        d="M0 0 Q${w*.7} -25 ${w} -105 Q${w*.8} -25 0 14Z"
        fill="${side<0 ? blue : copper}" opacity="${.35+.55*t}"/>`).join("");
    })}</g>`;
}

function strata() {
  return repeat(10,i => `<g transform="translate(295 ${375-i*17}) rotate(-14)">
    <path d="M-231 6 C-231 -96 -109 -130 13 -85 S230 -112 230 0 S82 139 -30 96 S-231 109 -231 6Z"
      fill="${i<5 ? blue : gold}" fill-opacity=".23" stroke="${i<5 ? blue : copper}" stroke-width="1.6"/>
    ${repeat(10,j => diamond(146*Math.cos(j*.628+i*.16),56*Math.sin(j*.628+i*.16),3,"white",.8))}
  </g>`);
}

// Translucent folds meet at the seam between the two practice cards.
function folds() {
  return repeat(9, i => {
    const edge = 35 + i*63;
    const peak = 230 + 28*i;
    return `<path d="M-30 ${edge} L300 ${peak} L${50+i*42} 630Z" fill="${blue}" opacity=".12"/>
      <path d="M630 ${600-edge} L300 ${peak} L${550-i*42} 630Z" fill="${gold}" opacity=".18"/>
      ${line(`M-30 ${edge} L300 ${peak} L630 ${600-edge}`, copper, .75, .65)}`;
  });
}

// A print registration strip and fanned page edges, with an open center.
function press() {
  return repeat(19, i => line(`M${430+i*12} -10 L${615-i*4} ${140+i*12} L640 455`,
    i%4 ? blue : copper, i%4 ? 1 : 3, .65)) +
    repeat(7, i => `<path d="M0 ${395+i*26} h${115-i*12} v15 H0Z"
      fill="${i<3 ? copper : blue}" opacity="${.7-i*.07}"/>`) +
    repeat(44, i => line(`M${10+i*7} 588 v-${i%5 ? 6 : 16}`, blue, 1.2));
}

function lattice() {
  // Offset each row to make a warped triangular scaffold, not a regular grid.
  const point = (i,j) => [
    i*50 + 23*Math.sin(j*1.3+i*.75),
    j*43 + 21*Math.cos(i*.85-j*.5)
  ];
  return repeat(14, j => repeat(12, i => {
    const a = point(i,j), b = point(i+1,j), c = point(i,j+1);
    const accent = (i+3*j)%7 === 0;
    return `<path d="M${a} L${b} ${c}Z" stroke="${accent ? copper : blue}"
      stroke-width=".85" fill="${gold}" fill-opacity="${accent ? .24 : 0}" opacity=".65"/>` +
      (accent ? diamond(...a, 4, copper) : "");
  }));
}

function crossStitch() {
  return repeat(12, j => repeat(20, i => {
    const size = 9 - .36*i - .7*j + 2*Math.sin(i+j);
    if (size < 1) return "";
    const x = 12+i*28, y = 12+j*28;
    return line(`M${x-size} ${y}h${size*2} M${x} ${y-size}v${size*2}`,
      (i+j)%4 ? blue : copper, size*.42, .72);
  }));
}

function horizon() {
  return [
    [gold, "M0 325 Q100 495 240 447 T600 380"],
    [copper, "M0 420 C180 345 225 635 600 415"],
    [blue, "M0 460 C150 640 390 370 600 540"],
    ["#233051", "M0 520 Q95 474 240 545 T600 515"]
  ].map(([fill, curve]) => `<path d="${curve} V600 H0Z" fill="${fill}" opacity=".48"/>`).join("");
}

function ridgeline() {
  return repeat(17, i => line(
    `M-30 ${380+i*13} Q100 ${195+i*16} 205 ${218+i*12} T420 ${144+i*10} T650 ${55+i*13}`,
    i % 5 ? blue : copper, i % 5 ? .8 : 1.5, .7
  ));
}

function sunprint() {
  return repeat(52, i => {
    const angle = (i + 1) * Math.PI / 106;
    const length = 145 + 34*Math.sin(i*.35);
    return line(`M608 -12 l${-length*Math.cos(angle)} ${length*Math.sin(angle)}`,
      i % 6 ? copper : blue, 1.1, .65);
  });
}

function current() {
  return repeat(11, i => {
    const crest = 70 + i*28;
    const y = 250 + 160*Math.sin(i*.65);
    return line(`M-40 ${y} C80 ${y-crest} 190 ${y+crest} 300 ${y} S520 ${y-crest*.7} 640 ${y+45}`,
      i % 3 ? blue : copper, i % 3 ? .8 : 1.7, .7);
  });
}

function hatch() {
  return repeat(36, i => line(
    `M${-80 + i * 22} 640 L${140 + i * 22} -40`,
    i % 4 ? blue : copper, i % 4 ? .7 : 1.5, .62
  ));
}

function restore() {
  return `<defs>
      <linearGradient id="restore-edge" x1="0" x2="1">
        <stop offset="0" stop-color="#000"/>
        <stop offset="0.9" stop-color="#000"/>
        <stop offset="1" stop-color="#000" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="restore-glint" x1="0" x2="1">
        <stop offset="0" stop-color="#fff4e6" stop-opacity="0"/>
        <stop offset="0.75" stop-color="#ffe2c2" stop-opacity=".55"/>
        <stop offset="1" stop-color="#fff" stop-opacity=".95"/>
      </linearGradient>
      <mask id="restore-gap" maskUnits="userSpaceOnUse" x="0" y="0" width="1061" height="708">
        <rect width="1061" height="708" fill="#fff"/>
        <rect class="restore-sweep" x="-262" y="360" width="262" height="150" fill="url(#restore-edge)"/>
      </mask>
      <mask id="restore-silhouette" maskUnits="userSpaceOnUse" x="0" y="0" width="1061" height="708" style="mask-type:alpha">
        <image href="assets/hero-figure-marble.png" width="1061" height="708"/>
      </mask>
    </defs>
    <image class="restore-figure" href="assets/hero-figure-marble.png" width="1061" height="708" mask="url(#restore-gap)"/>
    <g mask="url(#restore-silhouette)">
      <rect class="restore-sweep restore-glint" x="-36" y="360" width="36" height="150" fill="url(#restore-glint)"/>
    </g>`;
}

function softTissue() {
  return `<canvas class="tissue-canvas"></canvas>`;
}

function openPalm() {
  return `<image href="assets/renaissance-hand.png" width="1095" height="496" preserveAspectRatio="none"/>`;
}

function ribbon() {
  return repeat(8, i => {
    const y = 55 + i*72;
    return line(`M-40 ${y} C120 ${y-95} 250 ${y+145} 390 ${y-15} S560 ${y-130} 650 ${y+35}`,
      i % 2 ? blue : copper, 2.2, .68);
  });
}

export const studies = [
  { name: "Original", draw: null },
  { name: "Living graft", draw: graft, family: "Portfolio", tilt: true },
  { name: "Signal pulse", draw: signal, family: "Portfolio", wide: true },
  { name: "Halftone bloom", draw: imprint, family: "Portfolio", wide: true },
  { name: "Woven fibers", draw: fibers, family: "Abstract", wide: true },
  { name: "Frond", draw: frond, family: "Abstract", tilt: true },
  { name: "Tissue layers", draw: strata, family: "Abstract" },
  { name: "Folded planes", draw: folds, family: "Abstract", wide: true },
  { name: "Print marks", draw: press, family: "Editorial", wide: true },
  { name: "Scaffold", draw: lattice, family: "Abstract", wide: true },
  { name: "Cross stitch", draw: crossStitch, family: "Portfolio" },
  { name: "Horizon", draw: horizon, family: "Abstract", wide: true },
  { name: "Ridgeline", draw: ridgeline, family: "Abstract", wide: true },
  { name: "Sunprint", draw: sunprint, family: "Editorial", wide: true },
  { name: "Current", draw: current, family: "Abstract", wide: true },
  { name: "Ribbon", draw: ribbon, family: "Abstract", wide: true },
  { name: "Open palm", draw: openPalm, family: "Human", frame: "0 0 1095 496" },
  { name: "Restored hand", draw: restore, family: "Human", frame: "0 0 1061 708", tilt: true },
  { name: "Hatch", draw: hatch, family: "Editorial", wide: true },
  { name: "Soft tissue", draw: softTissue, family: "Living", html: true, mount: mountCells }
];
