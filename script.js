const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;

document.getElementById("year").textContent = new Date().getFullYear();

// Intro: letterbox bars part, then hero title rises
document.body.classList.add("locked");
setTimeout(() => {
  document.querySelector(".intro").classList.add("done");
  document.body.classList.remove("locked");
  document.body.classList.add("ready");
  setTimeout(() => document.querySelector(".intro").remove(), 1600);
}, reduced ? 0 : 1500);

// Nav background on scroll
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40), { passive: true });

// Scroll reveal + stat counters
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add("in");
    e.target.querySelectorAll("[data-count]").forEach(countUp);
    io.unobserve(e.target);
  }
}, { threshold: 0.15 });
document.querySelectorAll(".reveal").forEach((el, i) => {
  el.style.transitionDelay = `${(i % 3) * 0.08}s`;
  io.observe(el);
});

function countUp(el) {
  const end = +el.dataset.count;
  if (reduced) return (el.textContent = end);
  const start = performance.now();
  const tick = (t) => {
    const p = Math.min((t - start) / 1800, 1);
    el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Typewriter
const typed = document.querySelector(".typed");
const words = typed.dataset.words.split("|");
if (reduced) typed.textContent = words[0];
else {
  let w = 0, c = 0, deleting = false;
  (function type() {
    const word = words[w];
    typed.textContent = word.slice(0, c);
    if (!deleting && c === word.length) { deleting = true; return setTimeout(type, 1800); }
    if (deleting && c === 0) { deleting = false; w = (w + 1) % words.length; }
    c += deleting ? -1 : 1;
    setTimeout(type, deleting ? 35 : 75);
  })();
}

// Skills orbit: a line and a travelling pulse from the hub to each node, using the node's --x/--y
const orbit = document.querySelector(".orbit");
const nodes = [...orbit.querySelectorAll(".node")];
const finals = nodes.map((n) => ["--x", "--y"].map((v) => parseFloat(n.style.getPropertyValue(v))));
nodes.forEach((n, i) => {
  orbit.querySelector(".orbit-lines").insertAdjacentHTML("beforeend", `<line x1="50" y1="50" x2="${finals[i][0]}" y2="${finals[i][1]}"/>`);
  orbit.insertAdjacentHTML("afterbegin", `<span class="pulse" style="${n.getAttribute("style")}"></span>`);
});

// Skills scroll story: warp-speed stars -> hub forms, nodes ride a tilted ring -> nodes spread to final layout.
// shortcut: decided once at load; resizing across 860px needs a reload to switch modes.
if (!reduced && matchMedia("(min-width: 861px)").matches) {
  document.body.classList.add("scrolly");
  const pin = document.querySelector(".skills-pin"), hub = orbit.querySelector(".hub"), comet = orbit.querySelector(".comet");
  const warp = document.querySelector(".warp"), wctx = warp.getContext("2d");
  const streaks = Array.from({ length: 600 }, () => ({ a: Math.random() * Math.PI * 2, d: Math.random() }));
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  const RX = 33, RY = 8; // ring radii in % of the orbit box (matches .ring in CSS)

  (function frame(t) {
    requestAnimationFrame(frame);
    const r = pin.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    const p = clamp(-r.top / (r.height - innerHeight)), s = t / 1000;
    const warpK = 1 - clamp(p / 0.3), grow = ease(clamp(p / 0.3));
    const ring = clamp((p - 0.2) / 0.15) - clamp((p - 0.6) / 0.15), spread = ease(clamp((p - 0.55) / 0.3));

    orbit.style.setProperty("--ring", ring);
    orbit.style.setProperty("--spread", spread);
    orbit.classList.toggle("spread", spread > 0.98);
    hub.style.scale = 0.3 + 0.4 * grow + 0.3 * spread; // small sun during the ring phase, full size once spread
    hub.style.filter = `blur(${(1 - grow) * 10}px)`;

    nodes.forEach((n, i) => {
      const th = (i * 2 * Math.PI) / nodes.length + p * 6 + s * 0.15, z = Math.sin(th);
      const ox = 50 + RX * Math.cos(th), oy = 50 + RY * z, [fx, fy] = finals[i];
      n.style.left = ox + (fx - ox) * spread + "%";
      n.style.top = oy + (fy - oy) * spread + "%";
      n.style.scale = (0.55 + 0.2 * (z + 1)) * (1 - spread) + spread; // nearer = bigger
      n.style.opacity = clamp((p - 0.22 - i * 0.015) / 0.08);
      n.style.zIndex = spread > 0.5 ? 3 : z > 0 ? 4 : 1; // back half passes behind the hub
    });
    comet.style.left = 50 + RX * Math.cos(s * 1.4) + "%";
    comet.style.top = 50 + RY * Math.sin(s * 1.4) + "%";

    // warp streaks rushing out from the centre, fading as the hub forms
    if (warp.width !== warp.clientWidth || warp.height !== warp.clientHeight) { warp.width = warp.clientWidth; warp.height = warp.clientHeight; }
    const W = warp.width, H = warp.height, R = Math.hypot(W, H) / 2;
    wctx.clearRect(0, 0, W, H);
    if (warpK <= 0) return;
    for (const st of streaks) {
      st.d += (0.002 + st.d * 0.03) * (0.3 + warpK);
      if (st.d > 1) { st.d = 0.02; st.a = Math.random() * Math.PI * 2; }
      const r1 = st.d * R, r2 = r1 * (1 + 0.3 * warpK), c = Math.cos(st.a), sn = Math.sin(st.a);
      wctx.strokeStyle = `rgba(255, 190, 235, ${st.d * warpK})`;
      wctx.beginPath(); wctx.moveTo(W / 2 + c * r1, H / 2 + sn * r1); wctx.lineTo(W / 2 + c * r2, H / 2 + sn * r2); wctx.stroke();
    }
  })(0);
}

// Cursor glow, magnetic buttons, card tilt (desktop only)
if (finePointer && !reduced) {
  const glow = document.querySelector(".cursor-glow");
  addEventListener("pointermove", (e) => { glow.style.transform = `translate(${e.clientX - 260}px, ${e.clientY - 260}px)`; }, { passive: true });

  document.querySelectorAll(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  });

  document.querySelectorAll(".tilt").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    el.addEventListener("pointerleave", () => (el.style.transform = ""));
  });
} else {
  document.querySelector(".cursor-glow").style.display = "none";
}

// Background: drifting constellation that reacts to the cursor
const canvas = document.getElementById("field");
const ctx = canvas.getContext("2d");
let W, H, pts = [];
const mouse = { x: -9999, y: -9999 };

function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  canvas.style.width = W + "px"; canvas.style.height = H + "px";
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.min(110, Math.floor((W * H) / 14000));
  pts = Array.from({ length: n }, () => ({
    x: Math.random() * W, y: Math.random() * H,
    vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
    r: Math.random() * 1.4 + 0.3,
  }));
}
addEventListener("resize", resize);
addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
resize();

function draw() {
  ctx.clearRect(0, 0, W, H);
  for (const p of pts) {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0 || p.x > W) p.vx *= -1;
    if (p.y < 0 || p.y > H) p.vy *= -1;
    const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
    ctx.fillStyle = dm < 180 ? "rgba(255,138,61,0.9)" : "rgba(236,235,230,0.5)";
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < 130) {
        ctx.strokeStyle = `rgba(236,235,230,${0.12 * (1 - d / 130)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
  }
  if (!reduced) requestAnimationFrame(draw);
}
draw();
