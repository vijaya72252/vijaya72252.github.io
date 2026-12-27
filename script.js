const items = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  document.documentElement.classList.add("js");
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach((item) => observer.observe(item));
}

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const hero = document.querySelector(".hero-bg");
const bar = document.querySelector(".progress");

// Scroll progress bar and gentle hero parallax
addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  if (!reduceMotion && scrollY < innerHeight) hero.style.setProperty("--shift", `${scrollY * 0.08}px`);
}, { passive: true });

if (!reduceMotion) {
  // The hero photo drifts with the mouse or finger
  const header = document.querySelector(".hero");
  header.addEventListener("pointermove", (e) => {
    hero.style.setProperty("--mx", `${(0.5 - e.clientX / innerWidth) * 24}px`);
    hero.style.setProperty("--my", `${(0.5 - e.clientY / innerHeight) * 16}px`);
  });

  // Cards and panels tilt towards the pointer or finger
  document.querySelectorAll(".card > a, .panel").forEach((el) => {
    const tilt = (e) => {
      const box = el.getBoundingClientRect();
      const max = el.classList.contains("panel") ? 4 : 14;
      el.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * max}deg`);
      el.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * max}deg`);
    };
    const reset = () => {
      el.style.removeProperty("--rx");
      el.style.removeProperty("--ry");
    };
    el.addEventListener("pointermove", tilt);
    el.addEventListener("pointerdown", tilt);
    ["pointerleave", "pointerup", "pointercancel"].forEach((type) => el.addEventListener(type, reset));
  });

  // Ripple where the screen is tapped or clicked
  addEventListener("pointerdown", (e) => {
    const ring = document.createElement("span");
    ring.className = "ripple";
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    ring.addEventListener("animationend", () => ring.remove());
    document.body.append(ring);
  });

  // Cursor ring, only for devices with a mouse
  if (matchMedia("(pointer: fine)").matches) {
    const cursor = document.createElement("div");
    cursor.className = "cursor";
    document.body.append(cursor);
    addEventListener("pointermove", (e) => {
      cursor.style.translate = `${e.clientX}px ${e.clientY}px`;
      cursor.classList.add("on");
      cursor.classList.toggle("big", !!e.target.closest("a, button, input, textarea"));
    });
    document.documentElement.addEventListener("pointerleave", () => cursor.classList.remove("on"));
  }
}
