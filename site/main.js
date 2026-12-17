// Continuum showcase: screenshot lightbox, reveal on scroll, mobile menu.
// The hero universe lives in universe.js (built by scripts/build-site.ts).
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Lightbox for screenshots.
  const box = document.getElementById("lightbox");
  const boxImg = box.querySelector("img");
  let lastFocus = null;
  const close = () => { box.classList.remove("open"); boxImg.removeAttribute("src"); if (lastFocus) lastFocus.focus(); };
  document.querySelectorAll(".shot").forEach((fig) => {
    const img = fig.querySelector("img");
    fig.tabIndex = 0;
    fig.setAttribute("role", "button");
    fig.setAttribute("aria-label", "Enlarge: " + img.alt);
    const open = () => {
      lastFocus = fig;
      boxImg.src = img.currentSrc || img.src;
      boxImg.alt = img.alt;
      box.classList.add("open");
      box.focus();
    };
    fig.addEventListener("click", open);
    fig.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
  box.tabIndex = -1;
  box.addEventListener("click", close);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && box.classList.contains("open")) close(); });

  // Reveal on scroll. Content is only hidden once this script has run (the
  // "js" class), so the page reads in full without JavaScript.
  const items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -6% 0px" });
    items.forEach((el) => io.observe(el));
  }

  // The header is clear over the hero and solid over the page.
  const top = document.querySelector(".top");
  const hero = document.getElementById("hero");
  const solid = () => top.classList.toggle("solid", window.scrollY > (hero ? hero.offsetHeight - 80 : 10));
  solid();
  window.addEventListener("scroll", solid, { passive: true });

  // Mobile menu: close after choosing a section.
  const menu = document.querySelector(".menu");
  if (menu) menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu.removeAttribute("open")));

  // Mark the section in view in the header nav.
  const links = new Map([...document.querySelectorAll(".top nav a")].map((a) => [a.getAttribute("href").slice(1), a]));
  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const a = links.get(e.target.id);
        if (a && e.isIntersecting) { links.forEach((l) => l.classList.remove("on")); a.classList.add("on"); }
      }
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();
