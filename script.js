const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Reveal sections as they scroll into view
if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); seen.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => seen.observe(el));
}

// Progress bar, active menu link and layered parallax
const bar = document.querySelector(".progress");
const links = [...document.querySelectorAll(".nav ul a")];
const layers = document.querySelectorAll(".layer[data-speed]");
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  let current;
  links.forEach((a) => {
    if (document.querySelector(a.hash).getBoundingClientRect().top < innerHeight * 0.4) current = a;
  });
  links.forEach((a) => a.classList.toggle("active", a === current));
  if (!reduce && scrollY < innerHeight) {
    layers.forEach((l) => l.style.setProperty("--y", `${scrollY * l.dataset.speed}px`));
  }
}
addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Cards lean towards the mouse or finger
if (!reduce) {
  document.querySelectorAll(".card, .panel").forEach((el) => {
    const lean = (e) => {
      const b = el.getBoundingClientRect();
      const max = el.classList.contains("panel") ? 3 : 8;
      el.style.setProperty("--ry", `${((e.clientX - b.left) / b.width - 0.5) * max}deg`);
      el.style.setProperty("--rx", `${(0.5 - (e.clientY - b.top) / b.height) * max}deg`);
    };
    const reset = () => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); };
    el.addEventListener("pointermove", lean);
    el.addEventListener("pointerdown", lean);
    ["pointerleave", "pointerup", "pointercancel"].forEach((t) => el.addEventListener(t, reset));
  });
}

// Gulmohar tree and falling petals. The mouse or a finger stirs up wind.
const treeCanvas = document.getElementById("tree");
const petalCanvas = document.getElementById("petals");
const tctx = treeCanvas.getContext("2d");
const pctx = petalCanvas.getContext("2d");
const colors = ["#e4572e", "#f07c33", "#f4a23c", "#6fa35a"];
let wind = 0, time = 0, paused = reduce, blooms = [], petals = [];

function seeded(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function size(canvas, ctx) {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function branch(x, y, length, angle, depth, random) {
  const sway = Math.sin(time * 1.3 + depth) * 0.008 * (7 - depth) + wind * 0.004 * (7 - depth);
  const a = angle + sway;
  const x2 = x + Math.cos(a) * length;
  const y2 = y + Math.sin(a) * length;
  tctx.strokeStyle = "#6b4a33";
  tctx.lineWidth = depth * depth * length / 190 + 1;
  tctx.beginPath();
  tctx.moveTo(x, y);
  tctx.lineTo(x2, y2);
  tctx.stroke();
  if (depth <= 2) blooms.push([x2, y2, length]);
  if (depth === 0) return;
  [-1, 1].forEach((side) => {
    branch(x2, y2, length * (0.72 + random() * 0.12), a + side * (0.3 + random() * 0.4), depth - 1, random);
  });
}

function drawTree() {
  const w = treeCanvas.clientWidth, h = treeCanvas.clientHeight;
  const narrow = w < 820;
  const trunk = Math.min(h * (narrow ? 0.11 : 0.19), w * (narrow ? 0.2 : 0.12));
  tctx.clearRect(0, 0, w, h);
  tctx.lineCap = "round";
  blooms = [];
  branch(w * (narrow ? 0.62 : 0.76), h * 0.93, trunk, -Math.PI / 2, 7, seeded(11));
  const random = seeded(5);
  blooms.forEach(([x, y, len]) => {
    for (let i = 0; i < 4; i++) {
      tctx.fillStyle = colors[Math.floor(random() * random() * 4)];
      tctx.globalAlpha = 0.85;
      tctx.beginPath();
      tctx.arc(x + (random() - 0.5) * len, y + (random() - 0.5) * len * 0.7, 2 + random() * len * 0.14, 0, Math.PI * 2);
      tctx.fill();
    }
  });
  tctx.globalAlpha = 1;
}

function newPetal(y) {
  return { x: Math.random() * innerWidth, y: y ?? -20, size: 3 + Math.random() * 5,
    speed: 0.4 + Math.random() * 0.9, spin: Math.random() * 6, push: 0,
    color: colors[Math.floor(Math.random() * 4)] };
}

function drawPetals() {
  pctx.clearRect(0, 0, innerWidth, innerHeight);
  petals.forEach((p, i) => {
    p.spin += 0.03;
    p.push *= 0.95;
    p.y += p.speed;
    p.x += Math.sin(p.spin) * 0.7 + wind * 0.5 + p.push;
    if (p.y > innerHeight + 20) petals[i] = newPetal();
    if (p.x > innerWidth + 20) p.x = -20;
    if (p.x < -20) p.x = innerWidth + 20;
    pctx.fillStyle = p.color;
    pctx.beginPath();
    pctx.ellipse(p.x, p.y, p.size, p.size * 0.55, p.spin, 0, Math.PI * 2);
    pctx.fill();
  });
}

function resize() {
  size(treeCanvas, tctx);
  size(petalCanvas, pctx);
  petals = Array.from({ length: innerWidth < 820 ? 14 : 28 }, () => newPetal(Math.random() * innerHeight));
  drawTree();
}

function frame() {
  if (!paused) {
    time += 0.016;
    wind *= 0.97;
    if (scrollY < innerHeight) drawTree();
    drawPetals();
  }
  requestAnimationFrame(frame);
}

function gust(e) {
  if (paused) return;
  wind = Math.max(-4, Math.min(4, wind + (e.movementX || 0) * 0.02));
  petals.forEach((p) => {
    const dx = p.x - e.clientX;
    if (Math.hypot(dx, p.y - e.clientY) < 90) p.push = dx > 0 ? 4 : -4;
  });
}
addEventListener("pointermove", gust);
addEventListener("pointerdown", gust);

const button = document.getElementById("motion");
button.addEventListener("click", () => {
  paused = !paused;
  button.textContent = paused ? "Play motion" : "Pause motion";
});

let lastWidth = innerWidth;
addEventListener("resize", () => {
  // Phones resize when the address bar hides, so only rebuild on real width changes
  if (innerWidth !== lastWidth) { lastWidth = innerWidth; resize(); }
});
resize();
frame();
