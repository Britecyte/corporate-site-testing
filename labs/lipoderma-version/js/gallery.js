/**
 * Gallery — filterable before/after case grid with a drag comparison and lightbox.
 */

const DATA_URL = new URL('../data/gallery.json?v=20261201i', import.meta.url).href;
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = (s) => s.replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

function resolvePath(p) {
  if (!p) return '';
  if (/^(https?:|data:|\/|\.\.\/)/.test(p)) return p;
  return `../${p.replace(/^\.\//, '')}?v=20261201f`;
}

function framesFor(ex) {
  if (Array.isArray(ex.frames) && ex.frames.length >= 2) {
    return ex.frames.map((frame) => ({
      src: resolvePath(frame.src),
      label: frame.label || ''
    }));
  }
  const { before, after } = pairPaths(ex);
  return [
    { src: before, label: 'Before' },
    { src: after, label: 'After' }
  ];
}

function caseMedia(ex) {
  const frames = framesFor(ex);
  if (frames.length > 2) {
    return `<div class="compare" data-case-compare data-frames="${fmt(JSON.stringify(frames))}">
      <img class="compare-frame" src="${fmt(frames[0].src)}" alt="${fmt(frames[0].label)}" />
      <span class="compare-handle" aria-hidden="true"></span>
      <span class="compare-tag compare-tag--before">${fmt(frames[0].label)}</span>
      <input type="range" min="0" max="100" value="${100 / frames.length / 2}" class="visually-hidden" aria-label="Choose a photo" data-compare-range />
    </div>`;
  }

  const before = frames[0];
  const after = frames[1];
  const align = ex.slug === 'angie-full-face' ? ' align-angie' : '';
  return `<div class="compare${align}" data-case-compare>
    <img class="compare-before" src="${fmt(before.src)}" alt="${fmt(before.label)}" loading="lazy" />
    <img class="compare-after" src="${fmt(after.src)}" alt="${fmt(after.label)}" loading="lazy" />
    <span class="compare-handle" aria-hidden="true"></span>
    <span class="compare-tag compare-tag--before">${fmt(before.label)}</span>
    <span class="compare-tag compare-tag--after">${fmt(after.label)}</span>
    <input type="range" min="0" max="100" value="50" class="visually-hidden" aria-label="Reveal before or after" data-compare-range />
  </div>`;
}

function readFrames(el) {
  if (!el.dataset.frames) return [];
  try { return JSON.parse(el.dataset.frames); }
  catch { return []; }
}

function pairPaths(ex) {
  return {
    before: ex.before ? resolvePath(ex.before) : `../img/gallery/${ex.slug}-before.webp`,
    after: ex.after ? resolvePath(ex.after) : `../img/gallery/${ex.slug}-after.webp`,
  };
}

/* Two-photo wipe. Dragging right reveals more of the before photo, same as the rest of the site. */
function bindCompare(el) {
  const range = el.querySelector('[data-compare-range]');
  let dragging = false;

  const set = (pct) => {
    const v = Math.min(100, Math.max(0, pct));
    el.style.setProperty('--pos', `${v}%`);
    if (range) range.value = String(Math.round(v));
    const frames = readFrames(el);
    if (frames.length < 3) return;
    const index = Math.min(frames.length - 1, Math.floor(Math.min(v, 99.999) / 100 * frames.length));
    const frame = frames[index];
    const photo = el.querySelector('.compare-frame');
    if (photo && photo.getAttribute('src') !== frame.src) photo.src = frame.src;
    const tag = el.querySelector('.compare-tag--before');
    if (tag) tag.textContent = frame.label;
  };

  const pctFrom = (e) => {
    const r = el.getBoundingClientRect();
    const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left;
    return (x / r.width) * 100;
  };

  el.addEventListener('pointerdown', (e) => {
    dragging = true;
    el.setPointerCapture?.(e.pointerId);
    set(pctFrom(e));
  });
  el.addEventListener('pointermove', (e) => { if (dragging) set(pctFrom(e)); });
  const end = () => { dragging = false; };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', end);

  range?.addEventListener('input', () => set(Number(range.value)));
  set(range ? Number(range.value) : 50);
}

async function boot() {
  const grid = document.querySelector('[data-cases]');
  const rail = document.querySelector('[data-filters]');
  const lb = document.querySelector('[data-lightbox]');
  if (!grid) return;

  let categories = [];
  try {
    const res = await fetch(DATA_URL);
    categories = (await res.json()).categories || [];
  } catch {
    grid.innerHTML = '<p class="case-empty">Case documentation is temporarily unavailable.</p>';
    return;
  }

  let active = 'all';

  const tabs = [{ id: 'all', label: 'All cases' }, ...categories.map(c => ({ id: c.id, label: c.label }))];
  rail.innerHTML = tabs.map(t => `
    <button type="button" class="filter-btn${t.id === active ? ' is-active' : ''}"
            role="tab" aria-selected="${t.id === active}" data-filter="${fmt(t.id)}">${fmt(t.label)}</button>
  `).join('');

  const render = () => {
    const shown = categories.filter(c => active === 'all' || c.id === active);
    const cards = [];

    shown.forEach((cat) => {
      cat.examples.forEach((ex) => {
        const photo = Array.isArray(ex.row)
          ? `<div class="case-row">${ex.row.map((frame) => `
              <figure>
                <img src="${fmt(resolvePath(frame.src))}" alt="${fmt(frame.label || 'Hands')}" loading="lazy" />
                ${frame.label ? `<figcaption>${fmt(frame.label)}</figcaption>` : ''}
              </figure>`).join('')}</div>`
          : ex.image
          ? `<img class="case-photo" src="${fmt(resolvePath(ex.image))}" alt="${fmt(ex.title || 'Before and after')}" loading="lazy" />`
          : caseMedia(ex);
        const credit = ex.courtesy ? `<span class="case-credit">Courtesy of ${fmt(ex.courtesy)}</span>` : '';
        cards.push(`
          <article class="case" data-slug="${fmt(ex.slug)}" data-title="${fmt(cat.label)}" data-credit="${fmt(ex.courtesy || '')}">
            <div class="case-media">
              ${photo}
            </div>
            <div class="case-body">
              <span class="case-region">${fmt(cat.label)}</span>
              ${ex.caption ? `<span class="case-credit">${fmt(ex.caption)}</span>` : ''}
              ${credit}
            </div>
          </article>
        `);
      });
    });

    grid.innerHTML = cards.join('') || '<p class="case-empty">No cases in this region yet.</p>';
    grid.querySelectorAll('[data-case-compare]').forEach((el) => {
      bindCompare(el);
      const frames = readFrames(el);
      if (frames.length > 2) {
        const range = el.querySelector('[data-compare-range]');
        range?.dispatchEvent(new Event('input'));
      }
    });
  };

  rail.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-filter]');
    if (!btn) return;
    active = btn.dataset.filter;
    rail.querySelectorAll('[data-filter]').forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    render();
    const url = new URL(window.location.href);
    if (active === 'all') url.searchParams.delete('filter');
    else url.searchParams.set('filter', active);
    history.replaceState(null, '', url);
  });

  // Initial filter from URL
  const initial = new URLSearchParams(window.location.search).get('filter');
  if (initial && categories.some(c => c.id === initial)) active = initial;
  rail.querySelectorAll('[data-filter]').forEach(b => {
    const on = b.dataset.filter === active;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', String(on));
  });

  render();

  /* ── lightbox ─────────────────────────────────────────── */
  const lbTitle = lb.querySelector('[data-lb-title]');
  const lbCredit = lb.querySelector('[data-lb-credit]');
  let lastFocus = null;

  const open = (card) => {
    const compare = card.querySelector('[data-case-compare]');
    const row = card.querySelector('.case-row');
    const lbCompare = lb.querySelector('[data-lightbox-compare]');
    const lbRow = lb.querySelector('[data-lb-row]');
    if (!compare && !row) return;
    lastFocus = document.activeElement;
    if (row) {
      lbCompare.hidden = true;
      lbRow.hidden = false;
      lbRow.innerHTML = row.innerHTML;
      lbTitle.textContent = card.dataset.title || '';
      const caption = card.querySelector('.case-body .case-credit');
      lbCredit.textContent = card.dataset.credit
        ? `Courtesy of ${card.dataset.credit}`
        : (caption?.textContent || '');
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
      lb.querySelector('[data-lightbox-close]')?.focus();
      return;
    }
    lbRow.hidden = true;
    lbCompare.hidden = false;
    lbCompare.classList.toggle('align-angie', card.dataset.slug === 'angie-full-face');
    const frames = readFrames(compare);
    const framePhoto = lbCompare.querySelector('[data-lb-frame]');
    const ticks = lbCompare.querySelector('[data-lb-ticks]');
    const before = lbCompare.querySelector('[data-lb-before]');
    const after = lbCompare.querySelector('[data-lb-after]');
    const tagAfter = lbCompare.querySelector('.compare-tag--after');
    if (frames.length > 2) {
      lbCompare.dataset.frames = compare.dataset.frames;
      if (before) before.hidden = true;
      if (after) after.hidden = true;
      if (tagAfter) tagAfter.hidden = true;
      if (framePhoto) framePhoto.hidden = false;
      if (ticks) ticks.hidden = true;
      lbCompare.style.setProperty('--pos', `${100 / frames.length / 2}%`);
    } else {
      delete lbCompare.dataset.frames;
      if (before) { before.hidden = false; before.src = compare.querySelector('.compare-before')?.src || ''; }
      if (after) { after.hidden = false; after.src = compare.querySelector('.compare-after')?.src || ''; }
      if (tagAfter) tagAfter.hidden = false;
      if (framePhoto) framePhoto.hidden = true;
      if (ticks) ticks.hidden = true;
      lbCompare.style.setProperty('--pos', '50%');
    }
    if (!lbCompare._compareBound) {
      bindCompare(lbCompare);
      lbCompare._compareBound = true;
    }
    lbCompare.querySelector('[data-compare-range]')?.dispatchEvent(new Event('input'));
    lbTitle.textContent = card.dataset.title || '';
    lbCredit.textContent = card.dataset.credit ? `Courtesy of ${card.dataset.credit}` : '';
    lb.classList.add('is-open');
    lb.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    lb.querySelector('[data-lightbox-close]')?.focus();
  };

  const close = () => {
    lb.classList.remove('is-open');
    lb.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    lastFocus?.focus?.();
  };

  grid.addEventListener('click', (e) => {
    const card = e.target.closest('.case');
    if (!card) return;
    open(card);
  });

  lb.querySelector('[data-lightbox-close]')?.addEventListener('click', close);
  lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lb.classList.contains('is-open')) close();
  });

  if (REDUCED) document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
