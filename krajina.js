/* Papírová krajina na pozadí: vrstvy kopců, zavěšené hvězdy, sníh a konfety. */
(function () {
  const klid = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const krajina = document.getElementById("krajina");
  const zavesene = document.getElementById("zavesene");

  function nahoda(seed) {
    return function () {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  }

  /* sirka = kolikrát je vrstva širší než okno; čím bližší, tím rychleji jede */
  const VRSTVY = [
    { sirka: 1.35, vyska: 0.44, barva: "#4f74b5", strom: "#4568a6", vlna: 0.30, stromu: 7, vel: 0.5, seed: 11 },
    { sirka: 1.8, vyska: 0.33, barva: "#86a8dd", strom: "#7095cf", vlna: 0.34, stromu: 9, vel: 0.8, seed: 47 },
    { sirka: 2.5, vyska: 0.235, barva: "#bdd1ef", strom: "#a3bde6", vlna: 0.36, stromu: 12, vel: 1.1, seed: 83, chaloupka: true },
    { sirka: 3.2, vyska: 0.125, barva: "#f1f5fc", strom: "#dce7f7", vlna: 0.42, stromu: 8, vel: 1.0, seed: 29 }
  ];
  let postup = 0;

  function strom(x, y, v, barva) {
    const w = v * 0.36;
    let d = "";
    for (let i = 0; i < 3; i++) {
      const top = y - v + i * v * 0.24, dole = top + v * 0.42, s = w * (0.55 + i * 0.24);
      d += `M${x} ${top}L${x + s} ${dole}Q${x + s * 0.5} ${dole - v * 0.06} ${x} ${dole}Q${x - s * 0.5} ${dole - v * 0.06} ${x - s} ${dole}Z`;
    }
    return `<path d="${d}" fill="${barva}"/><rect x="${x - v * 0.03}" y="${y - v * 0.12}" width="${v * 0.06}" height="${v * 0.2}" fill="${barva}"/>`;
  }

  function chaloupka(x, y, v) {
    return `<g transform="translate(${x} ${y}) scale(${v / 100})">
      <defs><radialGradient id="teplo"><stop stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs><circle cx="0" cy="-30" r="125" fill="url(#teplo)"/>
      <path d="M26 -84h14v28h-14z" fill="#5d7fb9"/>
      <path d="M-48 -44h96v54h-96z" fill="#f7f9fd"/>
      <path d="M-62 -38L0 -92L62 -38Q48 -46 40 -38Q30 -47 20 -38Q10 -47 0 -38Q-10 -47 -20 -38Q-30 -47 -40 -38Q-48 -46 -62 -38Z" fill="#5d7fb9"/>
      <path d="M-34 -26h20v20h-20zM14 -26h20v20h-20z" fill="#ffcf6b"/>
      <path d="M-24 -26v20M-34 -16h20M24 -26v20M14 -16h20" stroke="#f7f9fd" stroke-width="2.5"/>
      <path d="M-8 10v-26a8 8 0 0 1 16 0v26z" fill="#c5304a"/>
    </g>`;
  }

  function postav() {
    const W = innerWidth, H = innerHeight;
    krajina.querySelectorAll(".vrstva").forEach(function (e) { e.remove(); });
    VRSTVY.forEach(function (v, vi) {
      const r = nahoda(v.seed), w = Math.round(W * v.sirka), h = Math.round(H * v.vyska);
      const krok = Math.max(150, Math.min(W * 0.28, 340)), body = [];
      for (let x = -krok; x <= w + krok * 2; x += krok) body.push([x, h * (0.28 + r() * v.vlna)]);
      let d = `M${body[0][0]} ${body[0][1]}`;
      for (let i = 1; i < body.length; i++) {
        const [x0, y0] = body[i - 1], [x1, y1] = body[i], m = (x0 + x1) / 2;
        d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`;
      }
      d += `V${h + 60}H${-krok}Z`;
      function vyskaV(x) {
        for (let i = 1; i < body.length; i++) if (x <= body[i][0]) {
          const [x0, y0] = body[i - 1], [x1, y1] = body[i], t = (x - x0) / (x1 - x0);
          return y0 + (y1 - y0) * (t * t * (3 - 2 * t));
        }
        return h / 2;
      }
      const domek = w - Math.min(W * 0.2, 250);
      let stromy = "";
      const zaklad = Math.min(H * 0.13, 115) * v.vel;
      for (let i = 0; i < v.stromu; i++) {
        const x = w * (i + 0.15 + r() * 0.7) / v.stromu, vel = zaklad * (0.7 + r() * 0.5);
        if (v.chaloupka && Math.abs(x - domek) < 130) continue;
        stromy += strom(x, vyskaV(x) + vel * 0.1, vel, v.strom);
      }
      if (v.chaloupka) stromy += chaloupka(domek, vyskaV(domek) + 4, Math.min(H * 0.13, 105));
      const el = document.createElement("div");
      el.className = "vrstva";
      el.style.cssText = `width:${w}px;height:${h}px;z-index:${vi + 1}`;
      el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${stromy}<path d="${d}" fill="${v.barva}"/></svg>`;
      el.dataset.draha = w - W;
      krajina.appendChild(el);
    });
    posun();
    povesit(W, H);
    velikostPlatna();
  }

  function posun() {
    krajina.querySelectorAll(".vrstva").forEach(function (e) {
      e.style.transform = `translate3d(${-e.dataset.draha * postup}px,0,0)`;
    });
  }

  /* Hvězdy a měsíc na nitích jako v papírovém divadle */
  function povesit(W, H) {
    const uzky = W < 720 || H < 520;
    const kusy = uzky
      ? [[8, 15, 24, 0], [90, 20, 26, 0], [78, 12, 16, 0]]
      : [[6, 27, 34, 0], [13, 46, 22, 0], [21, 17, 18, 0], [74, 15, 20, 0], [85, 31, 88, 1], [92, 47, 28, 0], [96.5, 18, 18, 0]];
    zavesene.innerHTML = kusy.map(function (k, i) {
      const tvar = k[3]
        ? '<path d="M66 4A48 48 0 1 0 96 78A40 40 0 1 1 66 4Z" fill="#f4f7fc"/>'
        : '<path d="M50 0L59 38L98 50L59 62L50 100L41 62L2 50L41 38Z" fill="#f4f7fc"/>';
      return `<div class="nit" style="left:${k[0]}%;height:${k[1]}vh;animation-delay:${-i * 1.7}s;--v:${k[2]}px"><svg viewBox="0 0 100 100">${tvar}</svg></div>`;
    }).join("");
  }

  /* --- sníh a konfety --- */
  const platno = document.getElementById("snih"), c = platno.getContext("2d");
  const platno2 = document.getElementById("konfety"), k2 = platno2.getContext("2d");
  let vlocky = [], konfety = [], pw = 0, ph = 0, posledni = 0, spinave = false;
  function velikostPlatna() {
    const d = Math.min(devicePixelRatio || 1, 2);
    pw = innerWidth; ph = innerHeight;
    [[platno, c], [platno2, k2]].forEach(function (q) { q[0].width = pw * d; q[0].height = ph * d; q[1].setTransform(d, 0, 0, d, 0, 0); });
    const pocet = klid ? 0 : Math.round(Math.min(90, pw / 11));
    vlocky = Array.from({ length: pocet }, function () {
      return { x: Math.random() * pw, y: Math.random() * ph, r: 1 + Math.random() * 2.6, v: 18 + Math.random() * 34, f: Math.random() * 6.3 };
    });
  }
  function kresli(t) {
    const dt = Math.min(0.05, (t - posledni) / 1000); posledni = t;
    c.clearRect(0, 0, pw, ph);
    c.fillStyle = "#fff";
    for (const v of vlocky) {
      v.y += v.v * dt; v.f += dt * 0.8; v.x += Math.sin(v.f) * 10 * dt;
      if (v.y > ph + 5) { v.y = -5; v.x = Math.random() * pw; }
      c.globalAlpha = 0.35 + v.r * 0.18;
      c.beginPath(); c.arc(v.x, v.y, v.r, 0, 6.3); c.fill();
    }
    c.globalAlpha = 1;
    if (konfety.length || spinave) k2.clearRect(0, 0, pw, ph);
    spinave = konfety.length > 0;
    for (let i = konfety.length - 1; i >= 0; i--) {
      const k = konfety[i];
      k.vy += 420 * dt; k.vx *= 1 - 1.1 * dt; k.vy = Math.min(k.vy, k.max);
      k.x += k.vx * dt + Math.sin(k.f) * 24 * dt; k.y += k.vy * dt; k.f += dt * k.o; k.r += dt * k.o;
      if (k.y > ph + 20) { konfety.splice(i, 1); continue; }
      k2.save(); k2.translate(k.x, k.y); k2.rotate(k.r); k2.scale(1, Math.cos(k.f * 1.6));
      k2.fillStyle = k.b; k2.fillRect(-k.s / 2, -k.s / 3, k.s, k.s * 0.66); k2.restore();
    }
    requestAnimationFrame(kresli);
  }
  requestAnimationFrame(kresli);

  const BARVY = ["#c5304a", "#f4f7fc", "#8fb0e3", "#ffcf6b", "#5d7fb9", "#d5d9df"];
  function konfetky(x, y, pocet) {
    if (klid) return;
    for (let i = 0; i < pocet; i++) {
      const u = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = 260 + Math.random() * 520;
      konfety.push({ x: x, y: y, vx: Math.cos(u) * v, vy: Math.sin(u) * v, max: 90 + Math.random() * 110, s: 7 + Math.random() * 8, f: Math.random() * 6, r: Math.random() * 6, o: 2 + Math.random() * 4, b: BARVY[i % BARVY.length] });
    }
  }

  let cekani = 0, sirka = 0;
  addEventListener("resize", function () {
    clearTimeout(cekani);
    /* na mobilu se výška mění i schováním lišty, kvůli tomu se nic nepřestavuje */
    cekani = setTimeout(function () { if (innerWidth !== sirka || !matchMedia("(pointer:coarse)").matches) { sirka = innerWidth; postav(); } }, 180);
  });
  sirka = innerWidth;
  postav();

  /* silueta sobího spřežení přeletí oblohu, když se dohraje minihra */
  function prelet() {
    if (klid || !Element.prototype.animate) return;
    const e = document.createElement("div"); e.className = "prelet";
    e.innerHTML = '<svg viewBox="0 0 230 70"><g fill="none" stroke="#dfe9f9" stroke-width="4" stroke-linecap="round"><path d="M8 58H62Q74 57 72 46M20 48V58M52 48V58M66 38Q95 46 118 36M108 44L100 60M116 44L124 58M136 42L128 58M142 40L152 54M160 42L152 58M168 42L176 56M188 40L180 56M194 38L204 52"/><path stroke-width="2.6" d="M148 14L142 2M145 8L138 6M152 13L155 2M200 12L194 0M197 6L190 4M204 11L207 0"/></g><g fill="#dfe9f9"><path d="M6 20Q16 36 32 36H54Q66 34 66 24Q76 48 52 50H22Q6 46 6 20ZM26 18h20v18H26z"/><ellipse cx="125" cy="38" rx="20" ry="9"/><path d="M136 36L146 14L160 18L156 24L148 26L144 42Z"/><ellipse cx="177" cy="36" rx="20" ry="9"/><path d="M188 34L198 12L212 16L208 22L200 24L196 40Z"/></g><circle cx="213" cy="17" r="4" fill="#ff5d78"/></svg>';
    krajina.appendChild(e);
    const w = innerWidth, y = innerHeight;
    e.animate([
      { transform: `translate(-150px,${y * 0.2}px) rotate(-9deg)` },
      { transform: `translate(${w * 0.5 - 65}px,46px) rotate(0deg)` },
      { transform: `translate(${w + 40}px,${y * 0.13}px) rotate(8deg)` }
    ], { duration: 3400, easing: "linear" }).onfinish = function () { e.remove(); };
  }

  window.KRAJINA = {
    klid: klid,
    postup: function (p) { postup = Math.max(0, Math.min(1, p)); posun(); },
    konfetky: konfetky,
    prelet: prelet
  };
})();
