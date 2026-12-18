/**
 * Britecyte — Corporate Site (New Build)
 * Self-contained, zero external dependencies, zero tracking.
 */

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const REDUCED = motionPreference.matches;

/* ── Header + Scroll-Spy ─────────────────────────────────── */
function initHeader() {
  const header = document.getElementById("site-header");
  if (!header) return;

  const navLinks = Array.from(document.querySelectorAll(".header-nav a[href^='#']"));
  const sections = navLinks
    .map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
    .filter((item) => item.el);

  let ticking = false;
  const update = () => {
    ticking = false;
    header.classList.toggle("is-stuck", window.scrollY > 24);

    const probe = header.offsetHeight + window.innerHeight * 0.25;
    let current = null;
    for (const item of sections) {
      const r = item.el.getBoundingClientRect();
      if (r.top <= probe && r.bottom > header.offsetHeight) {
        current = item.link;
      }
    }
    navLinks.forEach((a) => a.classList.toggle("is-current", a === current));
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
}

function initScrollReveals() {
  if (REDUCED || !("IntersectionObserver" in window)) return;

  const targets = Array.from(
    document.querySelectorAll(
      ".section-head > *, .approach-head, .approach-body, .approach-ticker, " +
      ".purpose-card, .stat-strip, .practice-tile, .journey-controls, .journey-rail, " +
      ".team-card, .pipeline-shell, .science-detail, " +
      ".journal-shell, .contact-intro, .contact-card"
    )
  );

  targets.forEach((el) => el.setAttribute("data-reveal", ""));
  document.documentElement.classList.add("js-reveal");

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("has-entered");
      entry.target.querySelectorAll("[data-count-up]").forEach((counter) => {
        if (!motionPreference.matches) countUp(counter);
      });
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -4% 0px", threshold: 0.05 });

  targets.forEach((element) => observer.observe(element));
}

function countUp(counter) {
  const total = Number(counter.textContent);
  const start = performance.now();
  counter.textContent = "0";

  const frame = (now) => {
    const progress = motionPreference.matches ? 1 : Math.min(1, (now - start) / 850);
    const eased = 1 - (1 - progress) ** 3;
    counter.textContent = String(Math.floor(total * eased));
    if (progress < 1) requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}

/* ── Mobile Navigation Drawer ────────────────────────────── */
function initMobileNav() {
  const toggle = document.querySelector("[data-menu-toggle]");
  const nav = document.querySelector("[data-mobile-nav]");
  if (!toggle || !nav) return;

  const setOpen = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  };

  toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
  nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setOpen(false);
      toggle.focus();
    }
  });
  window.matchMedia("(min-width: 66rem)").addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

/* ── Leadership bios (hover, tap, keyboard) ──────────────── */
function initTeam() {
  const cards = Array.from(document.querySelectorAll("[data-team-card]"));
  if (!cards.length) return;

  const close = (card) => {
    card.classList.remove("is-open");
    card.querySelector(".team-trigger")?.setAttribute("aria-expanded", "false");
  };

  cards.forEach((card) => {
    const trigger = card.querySelector(".team-trigger");
    if (!trigger) return;

    const bio = card.querySelector(".team-bio");
    const name = card.querySelector(".team-name")?.textContent?.trim();
    const monogram = card.querySelector(".team-monogram")?.textContent?.trim() || bio?.dataset.monogram;
    if (bio && name) {
      const heading = document.createElement("span");
      heading.className = "team-bio-name";
      heading.textContent = name;
      bio.prepend(heading);
    }
    if (bio && monogram) bio.dataset.monogram = monogram;

    trigger.addEventListener("click", () => {
      const willOpen = !card.classList.contains("is-open");
      cards.forEach((other) => {
        if (other !== card) close(other);
      });
      card.classList.toggle("is-open", willOpen);
      trigger.setAttribute("aria-expanded", String(willOpen));
    });
  });

  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-team-card]")) return;
    cards.forEach(close);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const openCard = cards.find((card) => card.classList.contains("is-open"));
    if (!openCard) return;
    close(openCard);
    openCard.querySelector(".team-trigger")?.focus();
  });

  const fitLine = (selector, floor) => {
    document.querySelectorAll(selector).forEach((el) => {
      el.style.fontSize = "";
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (size > floor && el.scrollWidth > el.clientWidth + 0.5) {
        size -= 0.5;
        el.style.fontSize = `${size}px`;
      }
    });
  };
  const fitNames = () => {
    fitLine(".team-name", 15);
    fitLine(".team-role", 11);
  };
  fitNames();
  document.fonts?.ready.then(fitNames);
  window.addEventListener("resize", fitNames);
}

/* ── Science step markers ────────────────────────────────── */
/* Keep matching text in a row starting on the same line when one item wraps. */
function initAlign() {
  const rows = [
    [".practice-tile", ".practice-title"],
    [".journey-card", "h3"],
    [".pipe-panel", ".pipe-panel-head"],
    [".pipe-panel", ".pipe-panel-brand, h3"],
    [".pipe-panel", ".pipe-panel-lead"],
    [".pipe-panel", ".pipe-facts"],
    [".journal-card", "h3"],
    [".stat-strip li", ".stat-label"],
  ];

  const apply = () => {
    rows.forEach(([cardSelector, slotSelector]) => {
      const groups = [];
      document.querySelectorAll(cardSelector).forEach((card) => {
        const slot = card.querySelector(slotSelector);
        if (!slot || getComputedStyle(card).display === "none" || getComputedStyle(slot).display === "none") return;
        const top = card.getBoundingClientRect().top;
        let group = groups.find((entry) => Math.abs(entry.top - top) < 48);
        if (!group) {
          group = { top, slots: [] };
          groups.push(group);
        }
        group.slots.push(slot);
      });
      groups.forEach((group) => group.slots.forEach((slot) => { slot.style.minHeight = ""; }));
      groups.forEach((group) => {
        const max = Math.max(...group.slots.map((slot) => slot.getBoundingClientRect().height));
        if (max < 1) return;
        group.slots.forEach((slot) => { slot.style.minHeight = `${Math.ceil(max)}px`; });
      });
    });

    document.querySelectorAll(".pipe-facts").forEach((grid) => {
      const slots = [...grid.querySelectorAll("dd")];
      slots.forEach((slot) => { slot.style.minHeight = ""; });
      const groups = [];
      slots.forEach((slot) => {
        const top = slot.getBoundingClientRect().top;
        let group = groups.find((entry) => Math.abs(entry.top - top) < 8);
        if (!group) {
          group = { top, slots: [] };
          groups.push(group);
        }
        group.slots.push(slot);
      });
      groups.forEach((group) => {
        if (group.slots.length < 2) return;
        const max = Math.max(...group.slots.map((slot) => slot.getBoundingClientRect().height));
        group.slots.forEach((slot) => { slot.style.minHeight = `${Math.ceil(max)}px`; });
      });
    });
  };

  apply();
  document.fonts?.ready.then(apply);
  window.addEventListener("resize", apply);
}

function initScience() {
  const platform = document.querySelector("[data-science-platform]");
  if (!platform) return;

  const steps = Array.from(platform.querySelectorAll("details[data-step]"));
  const markers = Array.from(platform.querySelectorAll("[data-marker]"));

  steps.forEach((details) => {
    details.addEventListener("toggle", () => {
      if (details.open) platform.dataset.step = details.dataset.step;
    });
  });

  markers.forEach((marker) => {
    marker.addEventListener("click", () => {
      const target = steps.find((details) => details.dataset.step === marker.dataset.marker);
      if (!target) return;
      target.open = true;
      target.querySelector("summary")?.focus({ preventScroll: true });
    });
  });

  const open = steps.find((details) => details.open);
  if (open) platform.dataset.step = open.dataset.step;
}

/* ── Interactive Pipeline Matrix + Mobile Carousel ───────── */
function initPipeline() {
  const root = document.querySelector("[data-pipeline]");
  if (!root) return;

  const tabs = Array.from(root.querySelectorAll("[data-pipe-tab]"));
  const panels = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
  const rail = root.querySelector(".pipe-dossier");
  const prevBtn = document.querySelector("[data-pipe-prev]");
  const nextBtn = document.querySelector("[data-pipe-next]");

  let activeIdx = 0;

  const updateCount = (idx) => {
    activeIdx = Math.max(0, Math.min(panels.length - 1, idx));
    if (prevBtn) prevBtn.disabled = activeIdx === 0;
    if (nextBtn) nextBtn.disabled = activeIdx === panels.length - 1;
    panels.forEach((panel, i) => panel?.classList.toggle("is-active", i === activeIdx));
  };

  const scrollRailTo = (idx) => {
    updateCount(idx);
    if (!rail || !panels[activeIdx]) return;
    const left = panels[activeIdx].getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
    rail.scrollTo({ left, behavior: REDUCED ? "auto" : "smooth" });
  };

  const selectByKey = (key, focus = false) => {
    tabs.forEach((tab, i) => {
      const on = tab.dataset.pipeTab === key;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      panels[i]?.classList.toggle("is-active", on);
      if (on) {
        updateCount(i);
        if (focus) tab.focus();
      }
    });
  };

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => selectByKey(tab.dataset.pipeTab));
    tab.addEventListener("keydown", (e) => {
      const pos = tabs.indexOf(tab);
      if (pos === -1) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        selectByKey(tabs[(pos + 1) % tabs.length].dataset.pipeTab, true);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        selectByKey(tabs[(pos - 1 + tabs.length) % tabs.length].dataset.pipeTab, true);
      }
    });
  });

  prevBtn?.addEventListener("click", () => scrollRailTo(activeIdx - 1));
  nextBtn?.addEventListener("click", () => scrollRailTo(activeIdx + 1));

  const section = root.closest("section");
  let pointerInside = false;
  section?.addEventListener("pointerenter", () => {
    pointerInside = true;
  });
  section?.addEventListener("pointerleave", () => {
    pointerInside = false;
  });
  const carousel = window.matchMedia("(max-width: 57.99rem)");
  document.addEventListener("keydown", (e) => {
    if (!carousel.matches) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const focused = section?.contains(document.activeElement);
    if (!focused && !pointerInside) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    e.preventDefault();
    scrollRailTo(activeIdx + (e.key === "ArrowRight" ? 1 : -1));
  });

  if (rail) {
    let scrollTimer = 0;
    rail.addEventListener(
      "scroll",
      () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          let closest = 0;
          let minD = Infinity;
          panels.forEach((panel, i) => {
            if (!panel) return;
            const left = panel.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
            const d = Math.abs(left - rail.scrollLeft);
            if (d < minD) {
              minD = d;
              closest = i;
            }
          });
          updateCount(closest);
        }, 90);
      },
      { passive: true }
    );
  }

  // External footer/link shortcut to jump to a specific pipeline product
  document.querySelectorAll("[data-jump-pipe]").forEach((link) => {
    link.addEventListener("click", () => {
      const key = link.dataset.jumpPipe;
      selectByKey(key);
      const idx = tabs.findIndex((t) => t.dataset.pipeTab === key);
      if (idx >= 0) scrollRailTo(idx);
    });
  });

  updateCount(0);
}

/* ── Interactive Journey Timeline Rail ───────────────────── */
function initJourney() {
  const rail = document.querySelector("[data-journey-rail]");
  if (!rail) return;

  const cards = Array.from(rail.querySelectorAll("[data-journey-card]"));
  const yearBtns = Array.from(document.querySelectorAll("[data-journey-index]"));
  const prevBtn = document.querySelector("[data-journey-prev]");
  const nextBtn = document.querySelector("[data-journey-next]");

  let active = 0;
  const maxLeft = () => Math.max(0, rail.scrollWidth - rail.clientWidth);
  const cardLeft = (card) => card.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
  const targetLeft = (idx) => Math.min(cardLeft(cards[idx]), maxLeft());

  const setActive = (idx, scrollInto = false) => {
    active = Math.max(0, Math.min(cards.length - 1, idx));
    cards.forEach((c, i) => c.classList.toggle("is-active", i === active));
    yearBtns.forEach((button, i) => {
      button.classList.toggle("is-active", i === active);
      button.setAttribute("aria-pressed", String(i === active));
    });
    if (scrollInto && cards[active]) {
      rail.scrollTo({ left: targetLeft(active), behavior: REDUCED ? "auto" : "smooth" });
    }
  };

  yearBtns.forEach((btn) => {
    btn.addEventListener("click", () => setActive(Number(btn.dataset.journeyIndex), true));
  });
  cards.forEach((card, i) => {
    card.addEventListener("click", () => setActive(i, true));
  });
  prevBtn?.addEventListener("click", () => setActive(active - 1, true));
  nextBtn?.addEventListener("click", () => setActive(active + 1, true));

  let scrollTimer = 0;
  rail.addEventListener(
    "scroll",
    () => {
      window.clearTimeout(scrollTimer);
      scrollTimer = window.setTimeout(() => {
        const end = maxLeft();
        if (cardLeft(cards[active]) >= end - 2 && rail.scrollLeft >= end - 2) return;
        if (Math.abs(targetLeft(active) - rail.scrollLeft) < 2) return;
        let closest = 0;
        let minD = Infinity;
        cards.forEach((card, i) => {
          const d = Math.abs(cardLeft(card) - rail.scrollLeft);
          if (d < minD) {
            minD = d;
            closest = i;
          }
        });
        setActive(closest, false);
      }, 90);
    },
    { passive: true }
  );
  setActive(0);
}

/* ── News & Peer-Reviewed Publications Journal ───────────── */
const JOURNAL_ITEMS = [
  {
    id: "beccio-cureus-2026",
    kind: "publication",
    tag: "Publication",
    dateLabel: "November 17, 2026",
    title: "Cureus publishes Beccio study on adipose allograft for facial and body volume loss",
    body: [
      "Cureus published a study by Michelle Beccio, FNP-BC, evaluating a human adipose tissue allograft for facial and body volume loss.",
      "The article reports favorable safety and aesthetic outcomes.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/beccio-cureus-2026.pdf",
  },
  {
    id: "chernoff-j-surg-2026",
    kind: "publication",
    tag: "Publication",
    dateLabel: "August 13, 2026",
    title: "Journal of Surgery publishes systematic review and meta-analysis of banked human adipose allograft",
    body: [
      "Journal of Surgery published a systematic review and meta-analysis by Greg Chernoff, MD, examining banked human adipose allograft for host-mediated replacement of dermal white adipose tissue and soft-tissue volumization in plastic and reconstructive surgery.",
      "The article reviews human clinical outcomes for adipose allograft injection or implantation and reports a favorable safety profile across included studies, while noting the need for larger comparative and randomized trials.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/chernoff-j-surg-2026.pdf",
  },
  {
    id: "danilkovitch-prs-go-2026",
    kind: "publication",
    tag: "Publication",
    dateLabel: "August 4, 2026",
    title: "PRS Global Open publishes Britecyte study on host-mediated volume restoration with human adipose allograft",
    body: [
      "Plastic and Reconstructive Surgery Global Open published a Britecyte study by Danilkovitch, Saunders, and Tom evaluating the mechanisms by which human adipose tissue allograft restores volume and the fate of donor-derived human DNA and proteins following implantation.",
      "The study reports that the allograft provides immediate volume restoration through structurally intact adipocytes, with retention maintained by host-mediated tissue regeneration in an in vivo model.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/danilkovitch-prs-go-2026.pdf",
  },
  {
    id: "schoenhaus-prs-go-2025",
    kind: "publication",
    tag: "Publication",
    dateLabel: "December 3, 2025",
    title: "PRS Global Open publishes pilot study on fat pad restoration in metatarsalgia patients",
    body: [
      "Plastic and Reconstructive Surgery Global Open published a pilot study by Jodi Schoenhaus Gold, DPM, evaluating human adipose tissue allograft implantation in patients with metatarsalgia secondary to plantar fat pad atrophy.",
      "The retrospective case series reports increased fat pad thickness in 9 of 10 treated feet at 12 weeks and improved Foot and Ankle Disability Index scores in 8 of 9 patients.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/schoenhaus-prs-go-2025.pdf",
  },
  {
    id: "mscrf-1m-grant-oa",
    kind: "news",
    tag: "News",
    dateLabel: "November 2025",
    title: "$1M MSCRF grant powers novel adipose allograft therapy for osteoarthritis",
    body: [
      "Britecyte announced a $1,000,000 Clinical Program Grant from the Maryland Stem Cell Research Fund (MSCRF) supporting novel adipose tissue allograft therapy for osteoarthritis.",
      "The award advances Britecyte’s clinical program evaluating BRC-OA, a human adipose allograft, for the treatment of knee osteoarthritis — a serious and debilitating disease affecting tens of millions of adults.",
    ],
    linkLabel: "Read press release (Business Wire)",
    linkUrl: "https://www.businesswire.com/news/home/20251104760038/en/%241M-Grant-from-the-Maryland-Stem-Cell-Research-Fund-MSCRF-Powers-Novel-Adipose-Tissue-Allograft-Therapy-for-Osteoarthritis",
  },
  {
    id: "mcginness-wounds-2025",
    kind: "publication",
    tag: "Publication",
    dateLabel: "September 2025",
    title: "Wounds publishes case series on adipose allograft for recalcitrant plantar ulcers",
    body: [
      "Wounds published a case series by Kristen McGinness, DPM, and colleagues assessing human cryopreserved adipose tissue allograft as an adjunct to standard of care in patients with chronic recalcitrant plantar ulcers.",
      "Seven of eight patients achieved complete closure within 2.8 months on average, with no product-related adverse events observed at the time of analysis.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/mcginness-wounds-2025.pdf",
  },
  {
    id: "mscrf-clinical-grant-brc-oa",
    kind: "news",
    tag: "Clinical",
    dateLabel: "July 2025",
    title: "MSCRF awards $1M clinical grant for BRC-OA knee osteoarthritis study",
    body: [
      "Britecyte’s clinical study — “A Phase 1/2a, Multicenter, Randomized, Controlled, Single-Blind, Dose-Finding Study to Evaluate the Safety and Efficacy of BRC-OA, a Human Adipose Allograft, for Treatment of Knee Osteoarthritis” — was awarded a $1,000,000 Clinical Program Grant from MSCRF.",
      "The multicenter trial is designed to evaluate safety, tolerability, and dose-finding for BRC-OA in patients with knee osteoarthritis.",
    ],
    linkLabel: "View MSCRF 2025 awardees",
    linkUrl: "http://www.mscrf.org/awardees#2025",
  },
  {
    id: "fda-safe-to-proceed-brc-oa",
    kind: "news",
    tag: "Regulatory",
    dateLabel: "February 2025",
    title: "Britecyte’s adipose tissue allograft earns FDA “Safe to Proceed” status",
    body: [
      "Work on behalf of Britecyte resulted in an FDA “safe to proceed” Investigational New Drug (IND) clearance for Britecyte’s Adipose Tissue Allograft (BRC-OA) for the treatment of knee osteoarthritis.",
      "“Regenerative medicine products may provide renewed hope for patients to walk without pain,” said Dr. Alla Danilkovitch, Founder and Chief Scientific Officer of Britecyte.",
    ],
    linkLabel: "Read press release (BioSpace)",
    linkUrl: "https://www.biospace.com/press-releases/britecytes-adipose-tissue-allograft-earns-safe-to-proceed-status-from-fda",
  },
  {
    id: "regulski-prs-go-2024",
    kind: "publication",
    tag: "Publication",
    dateLabel: "December 26, 2024",
    title: "PRS Global Open publishes pilot study on human adipose allograft for fat pad defects",
    body: [
      "Plastic and Reconstructive Surgery Global Open published a pilot study by Matthew J. Regulski, DPM, Molly C. Saunders, Sharron E. McCulloch, and Alla Danilkovitch, PhD, evaluating human cryopreserved adipose tissue allograft for fat pad defects in patients with preulcerative lesions.",
      "The retrospective clinical analysis reported no product-related adverse events and no ulcerations across an average 6.4-month follow-up period.",
    ],
    linkLabel: "Read publication (PDF)",
    linkUrl: "../../britecyte/assets/publications/regulski-prs-go-2024.pdf",
  },
  {
    id: "lifelink-britecyte-partnership",
    kind: "news",
    tag: "Partnership",
    dateLabel: "February 2024",
    title: "LifeLink Tissue Bank and Britecyte join forces on adipose tissue technology",
    body: [
      "LifeLink Tissue Bank, a non-profit leader in tissue allografts, announced a strategic collaboration with Britecyte to advance recovery, processing, and clinical application of human adipose tissue.",
      "“The partnership leverages the strengths of both organizations to advance the field of regenerative medicine, particularly in the clinical use of adipose tissue,” said Samson Tom, President, CEO, and Co-Founder of Britecyte.",
    ],
    linkLabel: "Read announcement (LifeLink Foundation)",
    linkUrl: "https://lifelinkfoundation.org/blog/lifelink-tissue-bank-britecyte-join-forces/",
  },
  {
    id: "mscrf-nash-grant-2022",
    kind: "news",
    tag: "News",
    dateLabel: "June 2022",
    title: "MSCRF awards $270K commercialization grant for NASH liver fibrosis research",
    body: [
      "Britecyte’s research project “A Mesenchymal Stem Cell Containing Matrix for Nonalcoholic Steatohepatitis (NASH)” was awarded a $270,000 Commercialization Program Grant from the Maryland Stem Cell Research Fund (MSCRF).",
      "The award supported early translational and commercialization work advancing Britecyte’s adipose-based regenerative medicine platform.",
    ],
    linkLabel: "View MSCRF 2022 awardees",
    linkUrl: "https://www.mscrf.org/awardees#2022",
  },
];

function esc(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function initJournal() {
  const reader = document.querySelector("[data-journal-reader]");
  const list = document.querySelector("[data-journal-list]");
  const rail = document.querySelector("[data-journal-rail]");
  const prevBtn = document.querySelector("[data-journal-prev]");
  const nextBtn = document.querySelector("[data-journal-next]");
  const countEl = document.querySelector("[data-journal-count]");
  const filterBtns = Array.from(document.querySelectorAll("[data-journal-filter]"));
  if (!reader || !list) return;

  let filter = "all";
  let selectedId = JOURNAL_ITEMS[0].id;
  let railIdx = 0;

  const cardMarkup = (item) => {
    const isPub = item.kind === "publication";
    const paras = item.body.map((p) => `<p>${esc(p)}</p>`).join("");
    return `
      <div class="journal-reader-meta">
        <span class="journal-tag ${isPub ? "journal-tag--pub" : ""}">${esc(item.tag)}</span>
        <span class="journal-date">${esc(item.dateLabel)}</span>
      </div>
      <h3>${esc(item.title)}</h3>
      <div class="journal-reader-body">${paras}</div>
      <div class="journal-reader-foot">
        <a class="arrow-link" href="${esc(item.linkUrl)}" target="_blank" rel="noopener noreferrer">
          ${esc(item.linkLabel)} <span aria-hidden="true">→</span>
        </a>
      </div>
    `;
  };

  const renderReader = (item) => {
    reader.innerHTML = cardMarkup(item);
  };

  const updateRailCount = (idx) => {
    const cards = rail ? Array.from(rail.querySelectorAll(".journal-card")) : [];
    railIdx = Math.max(0, Math.min(cards.length - 1, idx));
    if (countEl) countEl.textContent = cards.length ? `${railIdx + 1} / ${cards.length}` : "0 / 0";
  };

  const scrollRailTo = (idx) => {
    if (!rail) return;
    const cards = Array.from(rail.querySelectorAll(".journal-card"));
    updateRailCount(idx);
    const target = cards[railIdx];
    if (!target) return;
    const left = target.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
    rail.scrollTo({ left, behavior: REDUCED ? "auto" : "smooth" });
  };

  const renderList = () => {
    const visible = JOURNAL_ITEMS.filter((item) => filter === "all" || item.kind === filter);
    if (!visible.some((i) => i.id === selectedId) && visible.length) {
      selectedId = visible[0].id;
    }

    list.innerHTML = visible
      .map(
        (item) => `
      <button type="button" class="journal-item" role="option" aria-selected="${item.id === selectedId}" data-journal-id="${esc(item.id)}">
        <span class="journal-item-top">
          <span>${esc(item.tag)}</span>
          <span>${esc(item.dateLabel)}</span>
        </span>
        <span class="journal-item-title">${esc(item.title)}</span>
      </button>
    `
      )
      .join("");

    if (rail) {
      rail.innerHTML = visible
        .map((item) => `<article class="journal-card">${cardMarkup(item)}</article>`)
        .join("");
      rail.scrollTo({ left: 0, behavior: "auto" });
      updateRailCount(0);
    }

    list.querySelectorAll("[data-journal-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedId = btn.dataset.journalId;
        list.querySelectorAll("[data-journal-id]").forEach((b) => {
          b.setAttribute("aria-selected", String(b.dataset.journalId === selectedId));
        });
        const match = JOURNAL_ITEMS.find((i) => i.id === selectedId);
        if (match) renderReader(match);
      });
    });

    const activeItem = visible.find((i) => i.id === selectedId) || visible[0];
    if (activeItem) renderReader(activeItem);
  };

  prevBtn?.addEventListener("click", () => scrollRailTo(railIdx - 1));
  nextBtn?.addEventListener("click", () => scrollRailTo(railIdx + 1));

  if (rail) {
    let scrollTimer = 0;
    rail.addEventListener(
      "scroll",
      () => {
        window.clearTimeout(scrollTimer);
        scrollTimer = window.setTimeout(() => {
          const cards = Array.from(rail.querySelectorAll(".journal-card"));
          let closest = 0;
          let minD = Infinity;
          cards.forEach((card, i) => {
            const left = card.getBoundingClientRect().left - rail.getBoundingClientRect().left + rail.scrollLeft;
            const d = Math.abs(left - rail.scrollLeft);
            if (d < minD) {
              minD = d;
              closest = i;
            }
          });
          updateRailCount(closest);
        }, 90);
      },
      { passive: true }
    );
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.journalFilter;
      filterBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      renderList();
    });
  });

  renderList();
}

/* ── Contact Form (Local Preview, Zero Network Posts) ────── */
function initContactForm() {
  const form = document.querySelector("[data-contact-form]");
  if (!form) return;

  const ok = form.querySelector("[data-form-success]");
  const bad = form.querySelector("[data-form-error]");
  const subjectEl = document.getElementById("contact-subject");

  // Prefill inquiry type when clicking links from Pipeline cards
  document.querySelectorAll("[data-prefill-subject]").forEach((link) => {
    link.addEventListener("click", () => {
      if (subjectEl) subjectEl.value = link.dataset.prefillSubject;
    });
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ok.hidden = true;
    bad.hidden = true;
    if (form.elements.company && form.elements.company.value) return;

    const valid =
      form.elements.name.value.trim() &&
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.elements.email.value.trim()) &&
      form.elements.message.value.trim();

    if (!valid) {
      bad.hidden = false;
      return;
    }
    ok.hidden = false;
    form.reset();
  });
  form.hidden = false;
}

/* ── In-page links ───────────────────────────────────────── */
/* html { zoom: 0.9 } scales layout without scaling scroll offsets, so a
   normal hash jump lands further down the page the lower the section is. */
function layoutTop(el) {
  let top = 0;
  let node = el;
  while (node) {
    top += node.offsetTop;
    node = node.offsetParent;
  }
  return top;
}

function pageZoom() {
  const value = parseFloat(getComputedStyle(document.documentElement).zoom);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

function scrollToSection(el, behavior) {
  const header = document.getElementById("site-header");
  const zoom = pageZoom();
  const offset = header ? header.offsetHeight : 0;
  const top = Math.max(0, (layoutTop(el) - offset) * zoom);
  window.scrollTo({ top, behavior });
}

function initAnchorScroll() {
  const behavior = () => (REDUCED ? "auto" : "smooth");

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    const id = link.getAttribute("href").slice(1);
    const el = id && document.getElementById(id);
    if (!el) return;
    event.preventDefault();
    if (location.hash !== `#${id}`) history.pushState(null, "", `#${id}`);
    scrollToSection(el, behavior());
  });

  const fromHash = () => {
    const el = document.getElementById(location.hash.slice(1));
    if (el) scrollToSection(el, "auto");
  };

  window.addEventListener("popstate", fromHash);
  window.addEventListener("hashchange", fromHash);
  fromHash();
}

/* ── Footer Year & Boot ──────────────────────────────────── */
function boot() {
  const yearEl = document.querySelector("[data-year]");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initAnchorScroll();
  initHeader();
  initScrollReveals();
  initMobileNav();
  initTeam();
  initAlign();
  initScience();
  initPipeline();
  initJourney();
  initJournal();
  initContactForm();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
