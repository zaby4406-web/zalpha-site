/* =========================================================================
   Dither seams — the 1-bit dissolve that joins two tonal fields.
   One <canvas class="seam"> per joint. Seeded, cheap, theme aware.
   ========================================================================= */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
  (v) => (v + 0.5) / 16
);

/* ------------------------------------------------------------------ colour */

function parseColor(input) {
  const value = String(input || "").trim();
  if (!value) return null;

  if (value.startsWith("#")) {
    let hex = value.slice(1);
    if (hex.length === 3) hex = hex.replace(/./g, (c) => c + c);
    if (hex.length !== 6) return null;
    const n = parseInt(hex, 16);
    if (Number.isNaN(n)) return null;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  const rgb = value.match(/rgba?\(([^)]+)\)/i);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3 && parts.slice(0, 3).every((v) => !Number.isNaN(v))) {
      return { r: parts[0], g: parts[1], b: parts[2] };
    }
  }
  return null;
}

const mix = (a, b, t) => ({
  r: Math.round(a.r + (b.r - a.r) * t),
  g: Math.round(a.g + (b.g - a.g) * t),
  b: Math.round(a.b + (b.b - a.b) * t),
});

const css = (c) => `rgb(${c.r},${c.g},${c.b})`;

/* ------------------------------------------------------------------- noise */

function hash(x, y, seed) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, seed);
  const b = hash(xi + 1, yi, seed);
  const c = hash(xi, yi + 1, seed);
  const d = hash(xi + 1, yi + 1, seed);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

/* -------------------------------------------------------------------- draw */

function drawSeam(canvas) {
  const box = canvas.getBoundingClientRect();
  const width = Math.round(box.width);
  const height = Math.round(box.height);
  if (width < 2 || height < 2) return;

  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const pxW = Math.round(width * dpr);
  const pxH = Math.round(height * dpr);
  if (canvas.width !== pxW || canvas.height !== pxH) {
    canvas.width = pxW;
    canvas.height = pxH;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const styles = getComputedStyle(canvas);
  const top = parseColor(styles.getPropertyValue("--seam-a")) || { r: 6, g: 6, b: 7 };
  const bottom = parseColor(styles.getPropertyValue("--seam-b")) || { r: 11, g: 11, b: 15 };

  const tones = [top, mix(top, bottom, 0.34), mix(top, bottom, 0.67), bottom];
  const steps = tones.length - 1;
  const seed = Number(canvas.dataset.seed) || 1;
  const cell = 4;
  const cols = Math.ceil(width / cell);
  const rows = Math.ceil(height / cell);

  const pad = 0.1;

  for (let y = 0; y < rows; y += 1) {
    const v = rows > 1 ? y / (rows - 1) : 0;

    if (v <= pad || v >= 1 - pad) {
      ctx.fillStyle = css(v <= pad ? tones[0] : tones[steps]);
      ctx.fillRect(0, y * cell, width, cell);
      continue;
    }

    const ramp = (v - pad) / (1 - pad * 2);
    const windowSize = Math.sin(Math.PI * ramp);

    for (let x = 0; x < cols; x += 1) {
      const coarse = valueNoise(x * 0.11, y * 0.3, seed);
      const fine = valueNoise(x * 0.05 + 9, y * 0.16, seed + 3);
      const grain = valueNoise(x * 0.7, y * 0.7, seed + 21) - 0.5;
      const wobble =
        windowSize * ((coarse - 0.5) * 0.42 + (fine - 0.5) * 0.18 + grain * 0.1);
      const scaled = Math.max(0, Math.min(1, ramp + wobble)) * steps;
      const level = Math.floor(scaled);
      const frac = scaled - level;
      const bay = BAYER[(y % 4) * 4 + (x % 4)];
      const tone = tones[Math.min(steps, level + (frac > bay ? 1 : 0))];

      ctx.fillStyle = css(tone);
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
}

/* -------------------------------------------------------------------- boot */

export function initSeams() {
  const seams = Array.from(document.querySelectorAll("canvas.seam"));
  if (!seams.length) return;

  let frame = 0;
  const drawAll = () => {
    frame = 0;
    seams.forEach(drawSeam);
  };
  const schedule = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(drawAll);
  };

  drawAll();

  window.addEventListener("resize", schedule, { passive: true });
  window.addEventListener("orientationchange", schedule, { passive: true });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) schedule();
      },
      { rootMargin: "240px 0px" }
    );
    seams.forEach((seam) => io.observe(seam));
  }
}
