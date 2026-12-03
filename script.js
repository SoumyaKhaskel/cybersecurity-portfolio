(() => {
  const root = document.documentElement;
  const osReduce = matchMedia("(prefers-reduced-motion: reduce)");
  /* Motion is allowed unless the footer switch says off, or the OS asks for less and the switch hasn't said on. */
  const motionOK = () => root.classList.contains("motion-on") || (!root.classList.contains("motion-off") && !osReduce.matches);
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  /* ---- Theme toggle ---- */
  const themeBtn = document.getElementById("theme-toggle"), themeMeta = document.querySelector('meta[name="theme-color"]');
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    themeBtn.setAttribute("aria-label", t === "dark" ? "Switch to light theme" : "Switch to dark theme");
    themeMeta?.setAttribute("content", t === "dark" ? "#171012" : "#FBF7F2");
  }
  applyTheme(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    store("sk-theme", next);
    if (motionOK() && document.startViewTransition) document.startViewTransition(() => applyTheme(next));
    else applyTheme(next);
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
    let saved = null; try { saved = localStorage.getItem("sk-theme"); } catch (err) {}
    if (!saved) applyTheme(e.matches ? "dark" : "light");
  });

  /* ---- Animations switch ---- */
  const motionBtn = document.getElementById("motion-toggle"), motionLabel = motionBtn.querySelector("[data-motion-label]");
  function syncMotion() { const on = motionOK(); motionBtn.setAttribute("aria-pressed", String(on)); motionLabel.textContent = on ? "Animations on" : "Animations off"; }
  syncMotion();
  motionBtn.addEventListener("click", () => {
    const on = !motionOK();
    root.classList.toggle("motion-on", on); root.classList.toggle("motion-off", !on);
    store("sk-motion", on ? "on" : "off"); syncMotion();
    if (on) document.querySelectorAll(".rv").forEach(el => el.classList.add("in"));
  });
  osReduce.addEventListener("change", syncMotion);

  /* ---- Kinetic name: letters rise in, word by word ---- */
  const title = document.getElementById("hero-title");
  let n = 0;
  const parts = [...title.childNodes].filter(x => x.nodeType === 3).map(x => x.textContent.trim()).filter(Boolean);
  title.textContent = "";
  parts.forEach((word, wi) => {
    if (wi) title.append(document.createElement("br"));
    const w = document.createElement("span"); w.className = "word"; w.setAttribute("aria-hidden", "true");
    for (const c of word) { const s = document.createElement("span"); s.className = "ch"; s.textContent = c; s.style.setProperty("--i", n++); w.append(s); }
    title.append(w);
  });
  const playName = () => title.classList.add("go");

  /* ---- Rotating focus line ---- */
  const roles = document.querySelector(".roles-list");
  if (roles) {
    const count = roles.children.length - 1; let ri = 0;
    setInterval(() => {
      if (!motionOK() || document.hidden) return;
      ri++; roles.style.transform = `translateY(${-ri * 1.5}em)`;
      if (ri === count) setTimeout(() => { roles.classList.add("jump"); ri = 0; roles.style.transform = ""; void roles.offsetWidth; roles.classList.remove("jump"); }, 650);
    }, 2600);
  }

  /* ---- Intro ---- */
  const intro = document.getElementById("intro");
  const endIntro = () => { if (!intro?.isConnected && !root.classList.contains("has-intro")) return; root.classList.remove("has-intro"); intro?.remove(); playName(); };
  if (root.classList.contains("has-intro")) {
    intro.addEventListener("click", endIntro);
    setTimeout(endIntro, 4400);
  } else { intro?.remove(); playName(); }

  /* ---- Mobile menu ---- */
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.getElementById("primary-nav");
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
  });
  nav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => { menuButton.setAttribute("aria-expanded", "false"); nav.classList.remove("is-open"); }));

  /* ---- Scroll: progress bar, header, active nav, timeline ---- */
  const header = document.getElementById("site-header"), bar = document.getElementById("progress"), timeline = document.getElementById("timeline");
  const tracked = [...nav.querySelectorAll('a[href^="#"]')].map(link => ({ link, section: document.querySelector(link.getAttribute("href")) })).filter(x => x.section);
  let frame = 0;
  function onScroll() {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    header.classList.toggle("scrolled", scrollY > 20);
    const line = header.getBoundingClientRect().bottom + 48; let active = null;
    for (const t of tracked) if (t.section.getBoundingClientRect().top <= line) active = t;
    tracked.forEach(t => t.link.removeAttribute("aria-current")); active?.link.setAttribute("aria-current", "location");
    const r = timeline.getBoundingClientRect();
    timeline.style.setProperty("--p", Math.min(1, Math.max(0, (innerHeight * .75 - r.top) / r.height)));
  }
  addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener("resize", onScroll); onScroll();

  /* ---- Reveal on scroll ---- */
  if (!motionOK() || !("IntersectionObserver" in window)) document.querySelectorAll(".rv").forEach(el => el.classList.add("in"));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .1, rootMargin: "0px 0px -5% 0px" });
    document.querySelectorAll(".rv").forEach(el => io.observe(el));
  }

  /* ---- Learning-days counter (counts up once) ---- */
  const days = document.getElementById("learning-days");
  const fmt = n => new Intl.NumberFormat("en-IN").format(n) + "+";
  const calcDays = () => { const now = new Date(); return Math.max(0, Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(2023, 7, 19)) / 864e5)); };
  const target = calcDays();
  days.textContent = fmt(target);
  if (motionOK() && "IntersectionObserver" in window) {
    new IntersectionObserver((es, o) => { if (!es[0].isIntersecting) return; o.disconnect();
      const t0 = performance.now();
      (function tick(t) { const k = Math.min(1, (t - t0) / 1400); days.textContent = fmt(Math.round(target * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(tick); })(t0);
    }).observe(days);
  }

  /* ---- Glass sheen follows the pointer ---- */
  document.addEventListener("pointermove", e => {
    const g = e.target.closest?.(".lg"); if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty("--mx", `${e.clientX - r.left}px`); g.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  /* ---- Image dialog: the clicked image grows into the viewer (View Transitions), with a plain fallback ---- */
  const dialog = document.getElementById("image-dialog"), dImg = document.getElementById("dialog-image");
  let zoom = 1, fromImg = null;
  const canMorph = () => motionOK() && typeof document.startViewTransition === "function";
  const visible = el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  function showImage(src, alt) { dImg.src = src; dImg.alt = alt; zoom = 1; dImg.style.setProperty("--zoom", zoom); if (!dialog.open) dialog.showModal(); }
  async function openImage(t) {
    const src = t.dataset.zoomImage, thumb = t.querySelector("img"), alt = thumb?.alt || "Expanded portfolio image";
    if (!canMorph() || !thumb || !visible(thumb)) { fromImg = null; showImage(src, alt); return; }
    const pre = new Image(); pre.src = src;
    try { await pre.decode(); } catch (e) {}
    fromImg = thumb; thumb.style.viewTransitionName = "zoom-img";
    const vt = document.startViewTransition(() => { thumb.style.viewTransitionName = ""; dImg.style.viewTransitionName = "zoom-img"; showImage(src, alt); });
    vt.finished.finally(() => { dImg.style.viewTransitionName = ""; });
  }
  function closeImage() {
    if (!dialog.open) return;
    const back = fromImg; fromImg = null;
    if (!canMorph() || !back || !back.isConnected || !visible(back)) { dialog.close(); return; }
    dImg.style.viewTransitionName = "zoom-img";
    const vt = document.startViewTransition(() => { dImg.style.viewTransitionName = ""; back.style.viewTransitionName = "zoom-img"; dialog.close(); });
    vt.finished.finally(() => { back.style.viewTransitionName = ""; });
  }
  document.addEventListener("click", e => { const t = e.target.closest("[data-zoom-image]"); if (t) openImage(t); });
  dialog.querySelectorAll("[data-zoom-step]").forEach(b => b.addEventListener("click", () => { zoom = Math.min(2.4, Math.max(.8, zoom + Number(b.dataset.zoomStep))); dImg.style.setProperty("--zoom", zoom); }));
  dialog.querySelector("[data-zoom-reset]").addEventListener("click", () => { zoom = 1; dImg.style.setProperty("--zoom", zoom); });
  dialog.querySelector("form").addEventListener("submit", e => { e.preventDefault(); closeImage(); });
  dialog.addEventListener("cancel", e => { e.preventDefault(); closeImage(); });
  dialog.addEventListener("click", e => { if (e.target === dialog) closeImage(); });

  /* ---- Desktop only: cards tilt toward the pointer, buttons lean toward it and ripple on press ---- */
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const TILT = ".pcard, .ccard, .job, .skill, .edu, .billboard", MAGNET = ".btn, .row-controls button, .footer-links a, .theme-toggle, .motion-toggle";
  let tilted = null, pulled = null;
  document.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || !finePointer.matches || !motionOK()) return;
    const card = e.target.closest?.(TILT);
    if (tilted && tilted !== card) { tilted.style.rotate = ""; tilted = null; }
    if (card && !card.inert) {
      const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      const mag = Math.hypot(x, y);
      card.style.rotate = mag ? `${-y / mag} ${x / mag} 0 ${Math.min(1, mag * 2) * 5}deg` : ""; tilted = card;
    }
    const b = e.target.closest?.(MAGNET);
    if (pulled && pulled !== b) { pulled.style.translate = ""; pulled = null; }
    if (b) {
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const k = v => Math.max(-8, Math.min(8, v * .3));
      b.style.translate = `${k(dx)}px ${k(dy)}px`; pulled = b;
    }
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { if (tilted) tilted.style.rotate = ""; if (pulled) pulled.style.translate = ""; tilted = pulled = null; });
  document.addEventListener("pointerdown", e => {
    if (!motionOK()) return;
    const b = e.target.closest?.(MAGNET); if (!b) return;
    const r = b.getBoundingClientRect(), dot = document.createElement("span");
    dot.className = "ripple"; dot.style.left = `${e.clientX - r.left}px`; dot.style.top = `${e.clientY - r.top}px`;
    b.append(dot); dot.addEventListener("animationend", () => dot.remove());
  });

  /* ---- Rotating rows: glide one card left, hold 3 s, repeat (infinite loop) ---- */
  const DWELL = 3000, GLIDE = 850;
  function initRow(row) {
    const vp = row.querySelector(".row-viewport"), track = row.querySelector(".row-track");
    const originals = [...track.children];
    originals.forEach(el => { const c = el.cloneNode(true); c.classList.add("is-clone"); c.setAttribute("aria-hidden", "true"); c.inert = true; track.append(c); });
    let pos = 0, loop = 0, looping = false, onScreen = false, animating = false, nextAt = performance.now() + DWELL;
    const holds = new Set();

    function measure() {
      row.classList.remove("no-loop");
      const o = originals.filter(el => !el.hidden);
      const firstClone = [...track.querySelectorAll(".is-clone")].find(el => !el.hidden);
      if (!o.length || !firstClone) { looping = false; return; }
      loop = firstClone.offsetLeft - o[0].offsetLeft;
      looping = loop > vp.clientWidth + 4;
      row.classList.toggle("no-loop", !looping);
      pos = looping ? ((vp.scrollLeft % loop) + loop) % loop : vp.scrollLeft;
    }
    row.measure = () => { measure(); setActive(pos, true); nextAt = performance.now() + DWELL; };
    const wrap = p => looping ? ((p % loop) + loop) % loop : p;

    /* Card start positions, so every step lands exactly on a card edge. */
    const visibleItems = () => [...track.children].filter(el => !el.hidden && (looping || !el.classList.contains("is-clone")));
    function stops() {
      const items = visibleItems();
      const base = items[0]?.offsetLeft ?? 0;
      return items.map(el => el.offsetLeft - base);
    }

    /* Spotlight the card that sits at scroll offset `at`. `instant` skips the transition
       (used when the loop jumps from the clone set back to the identical original set). */
    function setActive(at, instant) {
      const items = visibleItems(); if (!items.length) return;
      const base = items[0].offsetLeft;
      let best = items[0], bestD = Infinity;
      for (const el of items) { const d = Math.abs(el.offsetLeft - base - at); if (d < bestD) { bestD = d; best = el; } }
      best.classList.remove("pop");
      if (best.classList.contains("is-active")) return;
      if (instant) track.classList.add("instant");
      track.querySelectorAll(".is-active").forEach(el => el.classList.remove("is-active"));
      best.classList.add("is-active");
      if (instant) requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove("instant")));
    }

    function go(direction) {
      if (animating) return;
      const s = stops(); if (!s.length) return;
      let from = pos, target;
      if (direction > 0) target = s.find(x => x > from + 2);
      else {
        if (looping && from < 2) { from += loop; vp.scrollLeft = from; }
        target = [...s].reverse().find(x => x < from - 2);
      }
      if (target === undefined) return;
      if (!looping) { setActive(target); vp.scrollTo({ left: target, behavior: motionOK() ? "smooth" : "auto" }); return; }
      if (!motionOK()) { pos = wrap(target); vp.scrollLeft = pos; setActive(pos, true); return; }
      setActive(target);
      const t0 = performance.now(); animating = true;
      (function anim(t) {
        const k = Math.min(1, (t - t0) / GLIDE), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        pos = from + (target - from) * e; vp.scrollLeft = pos;
        if (k < 1) requestAnimationFrame(anim);
        else {
          const wrapped = wrap(target) !== target;
          pos = wrap(target); vp.scrollLeft = pos; animating = false;
          if (wrapped) setActive(pos, true);
        }
      })(t0);
    }

    function tick(now) {
      const held = holds.size || !onScreen || document.hidden || dialog.open;
      if (held) nextAt = Math.max(nextAt, now + DWELL);
      else if (looping && motionOK() && !animating && now >= nextAt) { go(1); nextAt = now + GLIDE + DWELL; }
      requestAnimationFrame(tick);
    }

    let settle;
    vp.addEventListener("scroll", () => {
      if (animating || Math.abs(vp.scrollLeft - pos) < 2) return;
      pos = vp.scrollLeft;
      if (looping && pos >= loop) { pos -= loop; vp.scrollLeft = pos; }
      clearTimeout(settle); settle = setTimeout(() => setActive(pos), 160);  /* after a swipe or wheel scroll */
    }, { passive: true });

    row.querySelector("[data-row-prev]").addEventListener("click", () => { go(-1); nextAt = performance.now() + GLIDE + DWELL; });
    row.querySelector("[data-row-next]").addEventListener("click", () => { go(1); nextAt = performance.now() + GLIDE + DWELL; });

    vp.addEventListener("pointerenter", () => holds.add("hover"));
    vp.addEventListener("pointerleave", () => holds.delete("hover"));
    vp.addEventListener("focusin", () => holds.add("focus"));
    vp.addEventListener("focusout", e => { if (!vp.contains(e.relatedTarget)) holds.delete("focus"); });
    let touchTimer;
    vp.addEventListener("touchstart", () => { holds.add("touch"); clearTimeout(touchTimer); }, { passive: true });
    vp.addEventListener("touchend", () => { touchTimer = setTimeout(() => holds.delete("touch"), 2500); }, { passive: true });
    new IntersectionObserver(es => { onScreen = es[0].isIntersecting; }).observe(row);

    measure(); setActive(pos, true);
    addEventListener("load", () => { measure(); setActive(pos, true); });
    let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(measure, 150); });
    requestAnimationFrame(tick);
  }
  document.querySelectorAll("[data-row]").forEach(initRow);

  /* ---- Credential filters ---- */
  /* Drop the fade-in class once it has played, so it can't replay when a card leaves the spotlight. */
  document.addEventListener("animationend", e => { if (e.animationName === "pop") e.target.classList.remove("pop"); });
  const credRow = document.querySelector("#credentials [data-row]");
  const label = credRow.querySelector("[data-filter-label]"), count = credRow.querySelector("[data-count]");
  document.querySelectorAll("[data-filter]").forEach(btn => btn.addEventListener("click", () => {
    const f = btn.dataset.filter;
    document.querySelectorAll("[data-filter]").forEach(b => b.setAttribute("aria-pressed", String(b === btn)));
    const cards = [...credRow.querySelectorAll(".ccard")];
    cards.forEach(c => { c.hidden = !(f === "all" || c.dataset.cat === f); c.classList.remove("pop"); });
    const shown = cards.filter(c => !c.hidden && !c.classList.contains("is-clone"));
    if (motionOK()) { void credRow.offsetWidth; cards.filter(c => !c.hidden).forEach((c, i) => { c.style.animationDelay = `${Math.min(i, 6) * 50}ms`; c.classList.add("pop"); }); }
    label.textContent = f === "all" ? "All credentials" : btn.textContent;
    count.textContent = `${shown.length} item${shown.length === 1 ? "" : "s"}`;
    credRow.querySelector(".row-viewport").scrollLeft = 0;
    credRow.measure();
  }));
})();
