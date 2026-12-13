/* =========================================================================
   Zalpha Code — interaction layer
   Terminal typing, pointer spotlight, tilt, reveals, counters, downloads.
   ========================================================================= */

import { initSeams } from "./dither.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = window.matchMedia("(pointer: fine)").matches;

/* ------------------------------------------------------------- real assets */

function whenImageLoads(img, onReady) {
  if (!img) return;
  if (img.complete && img.naturalWidth > 0) {
    onReady();
    return;
  }
  img.addEventListener("load", onReady, { once: true });
}

$$("[data-logo-img]").forEach((img) => {
  whenImageLoads(img, () => img.closest("[data-brandmark]")?.classList.add("has-logo"));
});

const appwin = $("[data-appwin]");
whenImageLoads($("[data-shot]", appwin), () => appwin?.classList.add("has-shot"));

const shotsSection = $("[data-shots]");

$$("[data-shot-frame]").forEach((frame) => {
  whenImageLoads($("[data-shot-img]", frame), () => {
    frame.hidden = false;
    if (shotsSection) shotsSection.hidden = false;
  });
});

/* ------------------------------------------------------------------- toast */

const toastEl = $("#toast");
let toastTimer = 0;

function toast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove("show"), 2400);
}

/* ---------------------------------------------------------------- clipboard */

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to the legacy path */
  }

  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "-1000px";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  document.body.removeChild(area);
  return ok;
}

/* ------------------------------------------------------------------- theme */

const themeToggle = $("[data-theme-toggle]");
const themeMeta = document.querySelector('meta[name="theme-color"]');

function setTheme(theme, persist) {
  const light = theme === "light";
  const doc = document.documentElement;

  doc.setAttribute("data-theme", light ? "light" : "dark");
  themeToggle?.setAttribute("aria-pressed", String(light));
  themeToggle?.setAttribute(
    "aria-label",
    light ? "Switch to dark theme" : "Switch to light theme"
  );
  if (themeMeta) themeMeta.setAttribute("content", light ? "#f3f3f6" : "#060607");

  if (!persist) return;
  try {
    localStorage.setItem("zalpha-theme", light ? "light" : "dark");
  } catch {
    /* private mode — the theme just won't stick */
  }
}

themeToggle?.addEventListener("click", () => {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  setTheme(isLight ? "dark" : "light", true);
});

setTheme(
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark",
  false
);

/* ------------------------------------------------------------- scroll state */

const nav = $("#nav");
const progress = $(".scroll-progress i");
const progressBar = $(".scroll-progress");

function onScroll() {
  const y = window.scrollY || 0;
  nav?.classList.toggle("is-scrolled", y > 18);

  const doc = document.documentElement;
  const max = doc.scrollHeight - window.innerHeight;
  const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
  if (progress) progress.style.transform = `scaleX(${ratio})`;
  progressBar?.style.setProperty("--p", ratio.toFixed(4));
  progressBar?.classList.toggle("is-live", ratio > 0.002);
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", onScroll);
onScroll();

/* ----------------------------------------------------------------- parallax */

const parallaxLayers = $$("[data-parallax]").map((el) => ({
  el,
  speed: Number(el.dataset.parallax || 0),
  base: 0,
}));

if (parallaxLayers.length && !reduceMotion) {
  let queued = 0;

  const measure = () => {
    const y = window.scrollY || 0;
    parallaxLayers.forEach((layer) => {
      const rect = layer.el.getBoundingClientRect();
      layer.base = rect.top + y + rect.height / 2;
    });
  };

  const paint = () => {
    queued = 0;
    const mid = window.innerHeight / 2;
    const y = window.scrollY || 0;
    parallaxLayers.forEach((layer) => {
      const shift = (layer.base - y - mid) * layer.speed;
      layer.el.style.translate = `0 ${shift.toFixed(2)}px`;
    });
  };

  const queue = () => {
    if (!queued) queued = requestAnimationFrame(paint);
  };

  const refresh = () => {
    parallaxLayers.forEach((layer) => {
      layer.el.style.translate = "";
    });
    measure();
    paint();
  };

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", refresh);
  window.addEventListener("load", refresh);
  refresh();
}

/* ------------------------------------------------------------ mobile menu */

const burger = $(".nav-burger");
const mobileMenu = $("#mobile-menu");

function closeMenu() {
  if (!burger || !mobileMenu) return;
  burger.setAttribute("aria-expanded", "false");
  mobileMenu.hidden = true;
}

function menuIsOpen() {
  return burger?.getAttribute("aria-expanded") === "true";
}

burger?.addEventListener("click", () => {
  const open = burger.getAttribute("aria-expanded") === "true";
  burger.setAttribute("aria-expanded", String(!open));
  if (mobileMenu) mobileMenu.hidden = open;
});

$$("#mobile-menu a").forEach((a) => a.addEventListener("click", closeMenu));

document.addEventListener("click", (e) => {
  if (!menuIsOpen()) return;
  if (e.target instanceof Element && e.target.closest("#nav")) return;
  closeMenu();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeMenu();
});

/* ------------------------------------------------------------- reveal in view */

const revealTargets = $$(".reveal");
const stepsEl = $(".steps");

if (reduceMotion) {
  revealTargets.forEach((el) => el.classList.add("in"));
  stepsEl?.classList.add("in");
} else {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );

  revealTargets.forEach((el) => io.observe(el));
  if (stepsEl) io.observe(stepsEl);
}

/* ------------------------------------------------------------------ counters */

const counters = $$("[data-count]");
let countersStarted = false;

function animateCounter(el) {
  const target = Number(el.dataset.count || 0);
  const suffix = el.dataset.suffix || "";

  if (reduceMotion || target === 0) {
    el.textContent = `${target}${suffix}`;
    return;
  }

  const duration = 1400;
  const start = performance.now();

  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(tick);
    else el.textContent = `${target}${suffix}`;
  };
  requestAnimationFrame(tick);
}

const statsEl = $(".stats");
if (statsEl) {
  const statsObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting || countersStarted) return;
        countersStarted = true;
        counters.forEach(animateCounter);
        statsObserver.disconnect();
      });
    },
    { threshold: 0.35 }
  );
  statsObserver.observe(statsEl);
}

/* --------------------------------------------------------------- pointer glow */

const root = document.documentElement;

if (finePointer && !reduceMotion) {
  root.classList.add("is-pointer");

  let px = window.innerWidth / 2;
  let py = window.innerHeight * 0.28;
  let sx = px;
  let sy = py;
  let raf = 0;

  window.addEventListener(
    "pointermove",
    (e) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(frame);
    },
    { passive: true }
  );

  function frame() {
    sx += (px - sx) * 0.14;
    sy += (py - sy) * 0.14;

    root.style.setProperty("--sx", `${sx}px`);
    root.style.setProperty("--sy", `${sy}px`);

    const settled = Math.abs(px - sx) < 0.4 && Math.abs(py - sy) < 0.4;
    raf = settled ? 0 : requestAnimationFrame(frame);
  }
}

/* --------------------------------------------------------------------- tilt */

if (finePointer && !reduceMotion) {
  $$(".tilt").forEach((card) => {
    let raf = 0;
    let targetRx = 0;
    let targetRy = 0;
    let rx = 0;
    let ry = 0;

    const render = () => {
      rx += (targetRx - rx) * 0.16;
      ry += (targetRy - ry) * 0.16;
      card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
      const settled = Math.abs(targetRx - rx) < 0.02 && Math.abs(targetRy - ry) < 0.02;
      raf = settled ? 0 : requestAnimationFrame(render);
    };

    card.addEventListener(
      "pointermove",
      (e) => {
        const r = card.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;

        card.style.setProperty("--mx", `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(ny * 100).toFixed(1)}%`);

        const max = card.classList.contains("terminal") ? 3.4 : 5;
        targetRy = (nx - 0.5) * 2 * max;
        targetRx = (0.5 - ny) * 2 * max;

        if (!raf) raf = requestAnimationFrame(render);
      },
      { passive: true }
    );

    card.addEventListener("pointerleave", () => {
      targetRx = 0;
      targetRy = 0;
      if (!raf) raf = requestAnimationFrame(render);
    });
  });
}

/* ---------------------------------------------------------------------- FAQ */

$$(".faq-item").forEach((item) => {
  const button = $(".faq-q", item);
  const panel = $(".faq-a", item);

  button?.addEventListener("click", () => {
    const isOpen = item.classList.contains("open");

    $$(".faq-item").forEach((other) => {
      other.classList.remove("open");
      $(".faq-q", other)?.setAttribute("aria-expanded", "false");
      $(".faq-a", other)?.setAttribute("aria-hidden", "true");
    });

    if (!isOpen) {
      item.classList.add("open");
      button.setAttribute("aria-expanded", "true");
      panel?.setAttribute("aria-hidden", "false");
    }
  });
});

/* ------------------------------------------------------------ smooth anchors */

const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function smoothScrollTo(top) {
  const target = Math.max(0, top);

  if (reduceMotion) {
    window.scrollTo(0, target);
    return;
  }

  const start = window.scrollY || 0;
  const delta = target - start;
  if (Math.abs(delta) < 4) return;

  const duration = Math.min(1200, Math.max(460, Math.abs(delta) * 0.55));
  const from = performance.now();

  const step = (now) => {
    const t = Math.min(1, (now - from) / duration);
    window.scrollTo({ top: start + delta * easeInOutCubic(t), behavior: "instant" });
    if (t < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

$$('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (!id || id === "#") return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 86;
    smoothScrollTo(top);
    history.replaceState(null, "", id);
  });
});

/* ------------------------------------------------------------------- seams */

initSeams();
