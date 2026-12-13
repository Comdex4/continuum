// Continuum showcase: hero galaxy, screenshot lightbox, reveal on scroll.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Galaxy: a slowly turning disc of concept-stars, like the app's universe.
  // Most stars are dim (unseen), some bright (mastered), a few amber (due).
  const canvas = document.getElementById("galaxy");
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, dpr = 1, stars = [], links = [];
    let rng = 7;
    const rand = () => ((rng = (rng * 16807) % 2147483647) / 2147483647);

    const build = () => {
      stars = [];
      const n = Math.min(520, Math.round((w * Math.min(h, 1100)) / 1900));
      for (let i = 0; i < n; i++) {
        const arm = i % 3;
        const r = Math.pow(rand(), 0.7);
        const theta = arm * (Math.PI * 2 / 3) + r * 4.2 + (rand() - 0.5) * 0.9;
        const roll = rand();
        const kind = roll < 0.035 ? "due" : roll < 0.16 ? "bright" : roll < 0.42 ? "mid" : "dim";
        stars.push({ r, theta, z: (rand() - 0.5) * 0.12, kind, tw: rand() * Math.PI * 2 });
      }
      links = [];
      for (let i = 0; i < 26; i++) {
        const a = Math.floor(rand() * stars.length);
        let best = -1, bd = Infinity;
        for (let j = 0; j < stars.length; j++) {
          if (j === a) continue;
          const d = Math.abs(stars[j].r - stars[a].r) + Math.abs(((stars[j].theta - stars[a].theta + 9 * Math.PI) % (2 * Math.PI)) - Math.PI) * 0.12;
          if (d < bd && d > 0.03) { bd = d; best = j; }
        }
        if (best >= 0) links.push([a, best]);
      }
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      rng = 7; build();
    };

    const colour = { dim: "69,72,77", mid: "166,168,173", bright: "242,241,238", due: "232,180,126" };
    const size = { dim: 0.8, mid: 1.1, bright: 1.6, due: 1.8 };

    const project = (s, t) => {
      const cx = w * 0.74, cy = Math.min(h * 0.42, 400), R = Math.max(w, 900) * 0.5;
      const a = s.theta + t;
      const x = Math.cos(a) * s.r, y = Math.sin(a) * s.r;
      // tilt the disc and rotate it slightly, as in the app's default view
      const tilt = 0.38, rot = -0.42;
      const px = x * Math.cos(rot) - y * tilt * Math.sin(rot);
      const py = x * Math.sin(rot) + y * tilt * Math.cos(rot) + s.z;
      return [cx + px * R, cy + py * R];
    };

    const draw = (time) => {
      const t = reduce ? 0 : time * 0.000018;
      ctx.clearRect(0, 0, w, h);
      // core glow
      const g = ctx.createRadialGradient(w * 0.74, Math.min(h * 0.42, 400), 0, w * 0.74, Math.min(h * 0.42, 400), Math.max(w, 900) * 0.3);
      g.addColorStop(0, "rgba(242,241,238,0.07)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      ctx.lineWidth = 0.6;
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      for (const [a, b] of links) {
        const [x1, y1] = project(stars[a], t), [x2, y2] = project(stars[b], t);
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      }
      ctx.stroke();

      for (const s of stars) {
        const [x, y] = project(s, t);
        if (x < -10 || y < -10 || x > w + 10 || y > h + 10) continue;
        const pulse = s.kind === "due" && !reduce ? 0.65 + 0.35 * Math.sin(time * 0.002 + s.tw) : 1;
        const alpha = (s.kind === "dim" ? 0.7 : 0.95) * pulse;
        if (s.kind === "due" || s.kind === "bright") {
          ctx.fillStyle = `rgba(${colour[s.kind]},${0.12 * pulse})`;
          ctx.beginPath(); ctx.arc(x, y, size[s.kind] * 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = `rgba(${colour[s.kind]},${alpha})`;
        ctx.beginPath(); ctx.arc(x, y, size[s.kind], 0, Math.PI * 2); ctx.fill();
      }
      // fade toward the copy on the left and the bottom edge
      const fl = ctx.createLinearGradient(0, 0, w * 0.6, 0);
      fl.addColorStop(0, "rgba(0,0,0,0.85)"); fl.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = fl; ctx.fillRect(0, 0, w, h);
      const fb = ctx.createLinearGradient(0, h * 0.55, 0, h);
      fb.addColorStop(0, "rgba(0,0,0,0)"); fb.addColorStop(1, "rgba(0,0,0,1)");
      ctx.fillStyle = fb; ctx.fillRect(0, h * 0.55, w, h * 0.45);
    };

    let visible = true;
    const loop = (time) => {
      if (visible) draw(time);
      if (!reduce) requestAnimationFrame(loop);
    };
    resize();
    window.addEventListener("resize", () => { resize(); if (reduce) draw(0); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
    }
    if (reduce) draw(0); else requestAnimationFrame(loop);
  }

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

  // Reveal on scroll.
  const items = document.querySelectorAll(".reveal");
  if (reduce || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach((el) => io.observe(el));
  }
})();
