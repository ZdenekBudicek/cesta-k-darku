/* Minihry. Každá dostane desku (element), nastavení a sadu funkcí:
     skore(text)            přepíše počítadlo nad deskou
     hotovo(dodatek)        hra je vyhraná, dodatek se připíše pod hlášku
     otres()                zatřese deskou (a mobilem)
     prohra(text, znovu)    ukáže hlášku s tlačítkem, které hru spustí znovu
   a vrací funkci, která po hře uklidí. */
window.HRY = (function () {
  const BARVY = ["#e9566e", "#ffcf6b", "#a9c8ff", "#7cc9a5"];
  const dotyk = matchMedia("(pointer: coarse)").matches;

  function platno(deska, sirka, vyska) {
    const el = document.createElement("canvas");
    deska.appendChild(el);
    const c = el.getContext("2d");
    function zmer() {
      const d = Math.min(devicePixelRatio || 1, 2), w = deska.clientWidth;
      el.width = Math.round(w * d); el.height = Math.round(w * d * vyska / sirka);
      c.setTransform(el.width / sirka, 0, 0, el.width / sirka, 0, 0);
    }
    const ro = new ResizeObserver(zmer); ro.observe(deska); zmer();
    return { el: el, c: c, konec: function () { ro.disconnect(); } };
  }
  function smycka(fn) {
    let id = 0, minule = performance.now(), bezi = true;
    function krok(t) {
      if (!bezi) return;
      const dt = Math.max(0, Math.min(0.05, (t - minule) / 1000)); minule = t;
      fn(dt, t / 1000);
      id = requestAnimationFrame(krok);
    }
    id = requestAnimationFrame(krok);   /* až po přípravě hry, ne hned */
    return function () { bezi = false; cancelAnimationFrame(id); };
  }
  function zarovka(c, x, y, r, barva, zar) {
    if (zar) {
      const g = c.createRadialGradient(x, y, r * 0.4, x, y, r * 2.4);
      g.addColorStop(0, barva + "88"); g.addColorStop(1, barva + "00");
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 2.4, 0, 6.3); c.fill();
    }
    c.fillStyle = barva; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
    c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.arc(x - r * 0.3, y - r * 0.35, r * 0.26, 0, 6.3); c.fill();
  }

  /* drobné částice: záblesk při zisku, stopa za saněmi */
  function jiskry() {
    const a = [];
    return {
      pridej: function (x, y, barva, pocet) {
        for (let i = 0; i < pocet; i++) { const u = Math.random() * 6.3, v = 50 + Math.random() * 150; a.push({ x: x, y: y, vx: Math.cos(u) * v, vy: Math.sin(u) * v, z: 1, r: 1.5 + Math.random() * 3, b: barva }); }
      },
      stopa: function (x, y) { a.push({ x: x, y: y, vx: -90, vy: 10 + Math.random() * 24, z: 1, r: 1 + Math.random() * 2.2, b: Math.random() < 0.5 ? "#ffcf6b" : "#f4f7fc" }); },
      kresli: function (c, dt) {
        for (let i = a.length - 1; i >= 0; i--) {
          const q = a[i]; q.z -= dt * 1.7;
          if (q.z <= 0) { a.splice(i, 1); continue; }
          q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 2 * dt; q.vy *= 1 - 2 * dt;
          c.globalAlpha = q.z; c.fillStyle = q.b; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.3); c.fill();
        }
        c.globalAlpha = 1;
      }
    };
  }

  /* ---------- Světelný řetěz (had) ---------- */
  function had(deska, n, api) {
    const G = 14, B = 30, R = G * B, p = platno(deska, R, R), c = p.c, blesk = jiskry();
    let cil = n.cil || 8, s;
    const napoveda = document.createElement("p");
    napoveda.className = "napoveda";
    napoveda.textContent = dotyk ? "Přejeď prstem, kam má jet" : "Rozjeď to šipkami nebo WASD";
    deska.appendChild(napoveda);

    function novy() {
      s = { telo: [{ x: 6, y: 8 }, { x: 5, y: 8 }, { x: 4, y: 8 }], smer: { x: 1, y: 0 }, fronta: [], skore: 0, cas: 0, bezi: false, konec: false, G: G };
      s.minule = s.telo.slice();
      HRY.stav = s;
      jidlo(); pocitej(); napoveda.hidden = false;
    }
    function jidlo() {
      let f;
      do { f = { x: Math.floor(Math.random() * G), y: Math.floor(Math.random() * G) }; }
      while (s.telo.some(function (t) { return t.x === f.x && t.y === f.y; }));
      s.jidlo = f;
    }
    function pocitej() { api.skore("Žárovky " + s.skore + " / " + cil); }

    function smer(x, y) {
      if (s.konec) return;
      const posl = s.fronta.length ? s.fronta[s.fronta.length - 1] : s.smer;
      if (!s.bezi) {
        if (x === -1) {                  /* první tah doleva: řetěz se otočí */
          s.telo.reverse(); s.minule = s.telo.slice(); s.smer = { x: -1, y: 0 };
        }
        s.bezi = true; napoveda.hidden = true;
      }
      if ((posl.x === x && posl.y === y) || (posl.x === -x && posl.y === -y) || s.fronta.length > 2) return;
      s.fronta.push({ x: x, y: y });
    }
    function tik() {
      if (s.fronta.length) s.smer = s.fronta.shift();
      const h = { x: (s.telo[0].x + s.smer.x + G) % G, y: (s.telo[0].y + s.smer.y + G) % G };
      const sni = h.x === s.jidlo.x && h.y === s.jidlo.y;
      const zbytek = sni ? s.telo : s.telo.slice(0, -1);
      if (zbytek.some(function (t) { return t.x === h.x && t.y === h.y; })) {
        s.konec = true; api.otres();
        const novyCil = Math.max(4, cil - 2), sleva = novyCil < cil;
        cil = novyCil;
        api.prohra(sleva ? "Zamotalo se to. Nevadí, slevím ti na " + cil + (cil < 5 ? " žárovky." : " žárovek.") : "Zamotalo se to. Ještě jednou.", novy);
        return;
      }
      s.minule = s.telo.slice();
      s.telo = [h].concat(zbytek);
      if (sni) {
        s.skore++; ZVUK.cink(s.skore); pocitej();
        blesk.pridej((h.x + 0.5) * B, (h.y + 0.5) * B, BARVY[(s.skore - 1) % 4], 16);
        if (s.skore >= cil) { s.konec = true; api.hotovo(); } else jidlo();
      }
    }

    function poloha(i, t) {
      const a = s.telo[i], b = s.minule[Math.min(i, s.minule.length - 1)];
      if (Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1 || s.konec) return { x: (a.x + 0.5) * B, y: (a.y + 0.5) * B };
      return { x: (b.x + (a.x - b.x) * t + 0.5) * B, y: (b.y + (a.y - b.y) * t + 0.5) * B };
    }
    const stop = smycka(function (dt, cas) {
      const TIK = Math.max(0.125, 0.17 - s.skore * 0.005);   /* postupně zrychluje */
      if (s.bezi && !s.konec) { s.cas += dt; while (s.cas >= TIK && !s.konec) { s.cas -= TIK; tik(); } }
      const t = s.bezi ? s.cas / TIK : 1;
      c.fillStyle = "#16294f"; c.fillRect(0, 0, R, R);
      c.fillStyle = "rgba(169,200,255,.16)";
      for (let x = 1; x < G; x++) for (let y = 1; y < G; y++) { c.beginPath(); c.arc(x * B, y * B, 1.3, 0, 6.3); c.fill(); }
      zarovka(c, (s.jidlo.x + 0.5) * B, (s.jidlo.y + 0.5) * B, 9 + Math.sin(cas * 5) * 1.3, BARVY[s.skore % 4], true);
      const body = s.telo.map(function (_, i) { return poloha(i, t); });
      c.strokeStyle = "#5d7fb9"; c.lineWidth = 5; c.lineCap = c.lineJoin = "round";
      for (let i = 1; i < body.length; i++) {
        if (Math.hypot(body[i].x - body[i - 1].x, body[i].y - body[i - 1].y) > B * 1.6) continue;
        c.beginPath(); c.moveTo(body[i - 1].x, body[i - 1].y); c.lineTo(body[i].x, body[i].y); c.stroke();
      }
      for (let i = body.length - 1; i > 0; i--) zarovka(c, body[i].x, body[i].y, 8.5, BARVY[(i - 1) % 4], Math.sin(cas * 3 + i) > -0.3);
      const h = body[0], o = s.fronta[0] || s.smer;
      c.fillStyle = "#f4f7fc"; c.beginPath(); c.arc(h.x, h.y, 13, 0, 6.3); c.fill();
      c.fillStyle = "#16294f";
      [-1, 1].forEach(function (k) { c.beginPath(); c.arc(h.x + o.x * 5 - o.y * 4.6 * k, h.y + o.y * 5 + o.x * 4.6 * k, 2.4, 0, 6.3); c.fill(); });
      blesk.kresli(c, dt);
    });

    const KL = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
    function klavesa(e) { const k = KL[e.code]; if (k) { e.preventDefault(); smer(k[0], k[1]); } }
    let od = null;
    function dolu(e) { od = { x: e.clientX, y: e.clientY }; }
    function tah(e) {
      if (!od || (e.pointerType === "mouse" && !e.buttons)) return;
      const dx = e.clientX - od.x, dy = e.clientY - od.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      if (Math.abs(dx) > Math.abs(dy)) smer(Math.sign(dx), 0); else smer(0, Math.sign(dy));
      od = { x: e.clientX, y: e.clientY };
    }
    addEventListener("keydown", klavesa); addEventListener("pointerdown", dolu); addEventListener("pointermove", tah);
    novy();
    return function () {
      stop(); p.konec();
      removeEventListener("keydown", klavesa); removeEventListener("pointerdown", dolu); removeEventListener("pointermove", tah);
    };
  }

  /* ---------- Pexeso ---------- */
  const OBRAZKY = [
    ["hvězda", '<path d="M50 8L61 37L92 38L67 57L76 88L50 70L24 88L33 57L8 38L39 37Z" fill="#e0a526"/><path d="M50 8L50 70L24 88L33 57L8 38L39 37Z" fill="#ffcf6b"/>'],
    ["stromeček", '<path d="M44 78h12v14H44z" fill="#8a5a3c"/><path d="M50 6L72 36H62L80 60H68L88 82H12L32 60H20L38 36H28Z" fill="#3d8c6c"/><circle cx="43" cy="46" r="4.5" fill="#ffcf6b"/><circle cx="60" cy="55" r="4.5" fill="#e9566e"/><circle cx="36" cy="70" r="4.5" fill="#a9c8ff"/><circle cx="62" cy="73" r="4.5" fill="#ffcf6b"/>'],
    ["kapr", '<path d="M70 50L94 30Q88 50 94 70Z" fill="#48689f"/><path d="M6 52Q28 20 62 32Q78 40 80 50Q76 66 58 71Q28 78 6 52Z" fill="#6f93cf"/><path d="M34 30Q48 12 62 32Z" fill="#48689f"/><path d="M32 33Q42 50 32 69M46 40q7 6 0 12M58 40q7 6 0 12M52 54q7 6 0 11" fill="none" stroke="#dfe9f9" stroke-width="3" stroke-linecap="round"/><circle cx="21" cy="46" r="4" fill="#16294f"/>'],
    ["svíčka", '<path d="M38 42h24v40H38z" fill="#c5304a"/><path d="M38 42h24v9q-6 7-10 0q-6 8-14 1z" fill="#f0f4fb"/><path d="M50 8Q64 26 50 38Q36 26 50 8Z" fill="#ffcf6b"/><path d="M50 20Q57 29 50 36Q43 29 50 20Z" fill="#f08a3c"/><path d="M20 80h60q-4 12-16 12H36Q24 92 20 80z" fill="#48689f"/>'],
    ["zvonek", '<circle cx="50" cy="82" r="9" fill="#b8801a"/><path d="M50 14Q74 18 75 48Q76 66 88 76H12Q24 66 25 48Q26 18 50 14Z" fill="#ffcf6b"/><path d="M50 14Q74 18 75 48Q76 66 88 76H62Q64 30 50 14Z" fill="#e0a526"/><path d="M50 16L28 4Q20 18 50 16L72 4Q80 18 50 16Z" fill="#c5304a"/>'],
    ["vločka", '<g stroke="#5d86c9" stroke-width="6" stroke-linecap="round" fill="none"><path id="r" d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28"/><path d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28" transform="rotate(60 50 50)"/><path d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28" transform="rotate(120 50 50)"/><path d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28" transform="rotate(180 50 50)"/><path d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28" transform="rotate(240 50 50)"/><path d="M50 50V8M50 22L38 12M50 22L62 12M50 36L41 28M50 36L59 28" transform="rotate(300 50 50)"/></g>'.replace(' id="r"', "")]
  ];
  function zamichej(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pexeso(deska, n, api) {
    const balik = zamichej([0, 1, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5]);
    let otocene = [], nalezeno = 0, pokusu = 0, zamek = false, casovac = 0;
    const mriz = document.createElement("div");
    mriz.className = "pexeso";
    HRY.stav = { balik: balik };
    function pocitej() { api.skore("Dvojice " + nalezeno + " / 6"); }
    balik.forEach(function (druh, i) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "karta";
      b.setAttribute("aria-label", "Karta " + (i + 1) + ", zakrytá");
      b.innerHTML = '<span class="rub"></span><span class="lic"><svg viewBox="0 0 100 100" aria-hidden="true">' + OBRAZKY[druh][1] + "</svg></span>";
      b.addEventListener("click", function () {
        if (zamek || b.classList.contains("otocena")) return;
        b.classList.add("otocena"); b.setAttribute("aria-label", "Karta " + (i + 1) + ", " + OBRAZKY[druh][0]);
        ZVUK.karta();
        otocene.push({ b: b, druh: druh, i: i });
        if (otocene.length < 2) return;
        const dva = otocene; otocene = []; pokusu++;
        if (dva[0].druh === dva[1].druh) {
          nalezeno++; pocitej(); ZVUK.cink(nalezeno);
          dva.forEach(function (k) { k.b.classList.add("nalezena"); });
          if (nalezeno === 6) casovac = setTimeout(function () { api.hotovo("Stačilo ti " + pokusu + " tahů" + (pokusu <= 9 ? ", to už je skoro podezřelé." : ".")); }, 700);
        } else {
          zamek = true;
          casovac = setTimeout(function () {
            dva.forEach(function (k) { k.b.classList.remove("otocena"); k.b.setAttribute("aria-label", "Karta " + (k.i + 1) + ", zakrytá"); });
            zamek = false;
          }, 850);
        }
      });
      mriz.appendChild(b);
    });
    deska.appendChild(mriz); pocitej();
    return function () { clearTimeout(casovac); };
  }

  /* ---------- Chytání cukroví ---------- */
  function cukrovi(deska, n, api) {
    const W = 420, H = 420, p = platno(deska, W, H), c = p.c, cil = n.cil || 15, blesk = jiskry();
    const s = { x: W / 2, cilX: W / 2, veci: [], skore: 0, dalsi: 0.5, cas: 0, konec: false, texty: [], serie: 0, nejserie: 0, W: W };
    HRY.stav = s;
    const dr = { l: false, p: false };
    function pocitej() { api.skore("Cukroví " + Math.min(s.skore, cil) + " / " + cil + (s.serie >= 5 ? "  (dvojnásobek!)" : "")); }

    function kus(v) {
      c.save(); c.translate(v.x, v.y); c.rotate(v.r);
      if (v.typ === "uhli") {
        c.fillStyle = "#070d1c"; c.beginPath(); c.moveTo(-15, 4); c.lineTo(-9, -12); c.lineTo(6, -14); c.lineTo(16, -2); c.lineTo(9, 13); c.lineTo(-8, 13); c.closePath(); c.fill();
        c.strokeStyle = "#8296bb"; c.lineWidth = 1.6; c.stroke();
        c.fillStyle = "#3a4763"; c.beginPath(); c.moveTo(-9, -12); c.lineTo(6, -14); c.lineTo(0, -1); c.closePath(); c.fill();
      } else if (v.typ === "hvezda") {
        const g = c.createRadialGradient(0, 0, 4, 0, 0, 34); g.addColorStop(0, "rgba(255,207,107,.8)"); g.addColorStop(1, "rgba(255,207,107,0)");
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, 34, 0, 6.3); c.fill();
        c.fillStyle = "#ffcf6b"; c.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 20, u = i * 0.6283 - 1.57; c.lineTo(Math.cos(u) * r, Math.sin(u) * r); }
        c.closePath(); c.fill();
      } else if (v.typ === "linecke") {
        c.fillStyle = "#eec489";
        for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(Math.cos(i * 0.785) * 11, Math.sin(i * 0.785) * 11, 6, 0, 6.3); c.fill(); }
        c.beginPath(); c.arc(0, 0, 13, 0, 6.3); c.fill();
        c.fillStyle = "#c5304a"; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-14, -2, -6, -11, 0, -4); c.bezierCurveTo(6, -11, 14, -2, 0, 8); c.fill();
      } else if (v.typ === "rohlicek") {
        c.strokeStyle = "#f4dfb6"; c.lineWidth = 11; c.lineCap = "round"; c.beginPath(); c.arc(0, 5, 12, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.fillStyle = "#fff"; [[-9, -2], [-2, -7], [6, -5], [11, 1]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 1.5, 0, 6.3); c.fill(); });
      } else {
        c.fillStyle = "#b5713c"; c.beginPath();
        for (let i = 0; i < 10; i++) { const r = i % 2 ? 9 : 18, u = i * 0.6283 - 1.57; c.lineTo(Math.cos(u) * r, Math.sin(u) * r); }
        c.closePath(); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, 6, 0, 6.3); c.stroke();
      }
      c.restore();
    }
    const stop = smycka(function (dt) {
      if (!s.konec) {
        s.cas += dt;
        if (dr.l) s.cilX -= 460 * dt;
        if (dr.p) s.cilX += 460 * dt;
        s.cilX = Math.max(42, Math.min(W - 42, s.cilX));
        s.x += (s.cilX - s.x) * Math.min(1, dt * 18);
        s.dalsi -= dt;
        if (s.dalsi <= 0) {
          s.dalsi = 0.62 + Math.random() * 0.35;
          const typy = ["linecke", "rohlicek", "pernicek"];
          s.veci.push({ x: 28 + Math.random() * (W - 56), y: -24, v: 135 + Math.min(70, s.cas * 2) + Math.random() * 40, r: Math.random() * 6, o: (Math.random() - 0.5) * 3, typ: Math.random() < 0.25 ? "uhli" : Math.random() < 0.08 ? "hvezda" : typy[Math.floor(Math.random() * 3)] });
        }
        for (let i = s.veci.length - 1; i >= 0; i--) {
          const v = s.veci[i]; v.y += v.v * dt; v.r += v.o * dt;
          if (v.y > H - 66 && v.y < H - 34 && Math.abs(v.x - s.x) < 46) {
            s.veci.splice(i, 1);
            const uhli = v.typ === "uhli";
            s.serie = uhli ? 0 : s.serie + 1; s.nejserie = Math.max(s.nejserie, s.serie);
            const zisk = uhli ? -2 : (v.typ === "hvezda" ? 3 : 1) * (s.serie >= 5 ? 2 : 1);
            s.skore = Math.max(0, s.skore + zisk);
            if (uhli) api.otres(); else blesk.pridej(v.x, H - 52, "#ffcf6b", 9);
            s.texty.push({ x: v.x, y: H - 70, t: uhli ? "−2" : "+" + zisk, z: 1, b: uhli ? "#ff9db0" : "#ffcf6b" });
            if (uhli) ZVUK.vedle(); else ZVUK.cink(s.skore);
            pocitej();
            if (s.skore >= cil) { s.konec = true; api.hotovo("Nejdelší série: " + s.nejserie + "."); break; }
          } else if (v.y > H + 30) { s.veci.splice(i, 1); if (v.typ !== "uhli" && s.serie) { s.serie = 0; pocitej(); } }
        }
      }
      c.fillStyle = "#16294f"; c.fillRect(0, 0, W, H);
      c.fillStyle = "#24406f"; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H - 50); c.quadraticCurveTo(W * 0.3, H - 92, W * 0.6, H - 48); c.quadraticCurveTo(W * 0.85, H - 18, W, H - 56); c.lineTo(W, H); c.fill();
      s.veci.forEach(kus);
      /* ošatka */
      c.save(); c.translate(s.x, H - 34);
      c.fillStyle = "#c98f55"; c.beginPath(); c.moveTo(-46, -16); c.lineTo(46, -16); c.quadraticCurveTo(40, 22, 22, 22); c.lineTo(-22, 22); c.quadraticCurveTo(-40, 22, -46, -16); c.fill();
      c.strokeStyle = "#9c6a38"; c.lineWidth = 3; c.beginPath(); c.moveTo(-41, -3); c.lineTo(41, -3); c.moveTo(-35, 10); c.lineTo(35, 10); c.stroke();
      c.fillStyle = "#f4f7fc"; c.beginPath(); c.moveTo(-50, -20); c.lineTo(50, -20);
      for (let x = 40; x >= -50; x -= 20) c.arc(x, -12, 10, 0, Math.PI);
      c.fill(); c.fillStyle = "#c5304a"; c.fillRect(-50, -21, 100, 4); c.restore();
      blesk.kresli(c, dt);
      c.font = "700 24px 'Alegreya Sans', sans-serif"; c.textAlign = "center";
      for (let i = s.texty.length - 1; i >= 0; i--) {
        const q = s.texty[i]; q.z -= dt * 1.3; q.y -= 46 * dt;
        if (q.z <= 0) { s.texty.splice(i, 1); continue; }
        c.globalAlpha = q.z; c.fillStyle = q.b; c.fillText(q.t, q.x, q.y); c.globalAlpha = 1;
      }
    });
    function tah(e) { const r = p.el.getBoundingClientRect(); s.cilX = (e.clientX - r.left) / r.width * W; }
    function kl(e) {
      const dolu = e.type === "keydown";
      if (e.code === "ArrowLeft" || e.code === "KeyA") { dr.l = dolu; e.preventDefault(); }
      if (e.code === "ArrowRight" || e.code === "KeyD") { dr.p = dolu; e.preventDefault(); }
    }
    addEventListener("pointermove", tah); addEventListener("pointerdown", tah); addEventListener("keydown", kl); addEventListener("keyup", kl);
    pocitej();
    return function () {
      stop(); p.konec();
      removeEventListener("pointermove", tah); removeEventListener("pointerdown", tah); removeEventListener("keydown", kl); removeEventListener("keyup", kl);
    };
  }

  /* ---------- Stromeček: zopakuj pořadí ---------- */
  function stromecek(deska, n, api) {
    const cil = n.cil || 5;
    const OZD = [[200, 128, "#ffcf6b", "zlatá nahoře"], [152, 214, "#e9566e", "červená vlevo"], [250, 222, "#a9c8ff", "modrá vpravo"], [120, 312, "#7cc9a5", "zelená dole vlevo"], [270, 320, "#f4f7fc", "bílá dole vpravo"]];
    deska.insertAdjacentHTML("beforeend", `<svg class="strom" viewBox="0 0 400 400">
      <rect width="400" height="400" fill="#16294f"/>
      <path d="M0 352Q120 322 210 348T400 336V400H0Z" fill="#dfe9f9"/>
      <path d="M180 340h40v36h-40z" fill="#8a5a3c"/>
      <path d="M200 176L330 350Q300 364 270 350Q236 366 200 350Q164 366 130 350Q100 364 70 350Z" fill="#2c6a55"/>
      <path d="M200 106L300 258Q276 270 250 258Q224 272 200 258Q176 272 150 258Q124 270 100 258Z" fill="#37806a"/>
      <path d="M200 46L268 166Q244 178 224 166Q212 174 200 168Q188 174 176 166Q156 178 132 166Z" fill="#45967c"/>
      <path class="spice" d="M200 14L208 36L231 37L213 51L219 73L200 60L181 73L187 51L169 37L192 36Z"/>
      ${OZD.map(function (o, i) { return `<g class="ozdoba" data-i="${i}" role="button" tabindex="0" aria-label="Ozdoba ${o[3]}" style="--b:${o[2]}"><circle class="zar" cx="${o[0]}" cy="${o[1]}" r="44"/><circle class="plocha" cx="${o[0]}" cy="${o[1]}" r="38"/><path d="M${o[0] - 6} ${o[1] - 32}h12v10h-12z" fill="#c9ced8"/><circle class="koule" cx="${o[0]}" cy="${o[1]}" r="25"/><path d="M${o[0] - 14} ${o[1] - 8}a17 17 0 0 1 12 -10" stroke="#fff" stroke-opacity=".75" stroke-width="4" fill="none" stroke-linecap="round"/></g>`; }).join("")}
    </svg>`);
    const svg = deska.querySelector(".strom"), ozdoby = [...svg.querySelectorAll(".ozdoba")];
    const poradi = []; let kde = 0, hraje = false, casovace = [];
    const s = HRY.stav = { poradi: poradi, naRade: function () { return hraje; } };
    function za(f, ms) { casovace.push(setTimeout(f, ms)); }
    function rozsvit(i, ms) {
      ozdoby[i].classList.add("sviti"); ZVUK.ozdoba(i);
      za(function () { ozdoby[i].classList.remove("sviti"); }, ms);
    }
    function pridej() {
      let d;
      do { d = Math.floor(Math.random() * 5); } while (poradi.length && d === poradi[poradi.length - 1]);
      poradi.push(d);
    }
    function prehraj(text) {
      hraje = false; kde = 0; svg.classList.remove("hraj");
      api.skore(text || "Dívej se");
      poradi.forEach(function (o, i) { za(function () { rozsvit(o, 420); }, 900 + i * 620); });
      za(function () { hraje = true; svg.classList.add("hraj"); api.skore("Teď ty: " + poradi.length + " z " + cil); }, 900 + poradi.length * 620);
    }
    function stisk(i) {
      if (!hraje) return;
      rozsvit(i, 260);
      if (poradi[kde] !== i) { hraje = false; svg.classList.remove("hraj"); za(ZVUK.vedle, 180); api.otres(); api.skore("Vedle, koukni znovu"); za(function () { prehraj("Dívej se ještě jednou"); }, 900); return; }
      kde++;
      if (kde < poradi.length) return;
      hraje = false; svg.classList.remove("hraj");
      if (poradi.length >= cil) {
        za(function () { svg.classList.add("hotovo"); api.skore("Svítí!"); }, 350);
        za(function () { api.hotovo(); }, 1300);
      } else { api.skore("Správně"); pridej(); za(prehraj, 600); }
    }
    ozdoby.forEach(function (o, i) {
      o.addEventListener("pointerdown", function () { stisk(i); });
      o.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); stisk(i); } });
    });
    pridej(); pridej(); prehraj();
    return function () { casovace.forEach(clearTimeout); };
  }

  return { had: had, pexeso: pexeso, cukrovi: cukrovi, stromecek: stromecek, stav: null,
    pomoc: { platno: platno, smycka: smycka, jiskry: jiskry, dotyk: dotyk } };
})();
