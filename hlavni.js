/* Průběh celé cesty: úvod → kroky z nastaveni.js → rozbalení → dárek. */
(function () {
  const N = window.NASTAVENI, scena = document.getElementById("scena");
  const KLIC = "darek-krok-2";
  const KLIC_NE = "darek-ne";
  let krok = -1, uklid = null;
  /* kolikrát zkusila NE; na konci se to dozví */
  let neKliku = 0;
  try { neKliku = parseInt(localStorage.getItem(KLIC_NE), 10) || 0; } catch (e) {}
  function pocitejNe(n) { neKliku = n; try { localStorage.setItem(KLIC_NE, n); } catch (e) {} }

  function T(t) { return String(t || "").replace(/\{osloveni\}/g, N.osloveni || ""); }
  function h(tag, trida, text) {
    const e = document.createElement(tag);
    if (trida) e.className = trida;
    if (text != null) e.textContent = T(text);
    return e;
  }
  function uloz(k) { try { k == null ? localStorage.removeItem(KLIC) : localStorage.setItem(KLIC, k); } catch (e) {} }
  function nacti() { try { return parseInt(localStorage.getItem(KLIC), 10) || 0; } catch (e) { return 0; } }

  /* tlačítko jako jmenovka na dárek */
  function jmenovka(text, trida) {
    const b = h("button", "jmenovka " + (trida || "")); b.type = "button";
    b.appendChild(h("span", "", text));
    return b;
  }
  function popisek(b, text) { b.firstChild.textContent = text; }

  function ukaz(sekce) {
    if (uklid) { uklid(); uklid = null; }
    [...scena.children].forEach(function (s) {
      s.classList.add("pryc"); s.inert = true;
      setTimeout(function () { s.remove(); }, KRAJINA.klid ? 0 : 420);
    });
    scena.appendChild(sekce); scrollTo(0, 0);
    const nadpis = sekce.querySelector("h1,h2");
    if (nadpis) { nadpis.tabIndex = -1; nadpis.focus({ preventScroll: true }); }
  }

  /* ---------- řetěz žárovek nahoře = postup ---------- */
  const retez = document.getElementById("retez");
  function kresliRetez() {
    if (!retez.clientWidth) return;
    const n = N.kroky.length, w = retez.clientWidth, m = Math.min(26, w * 0.05), d = (w - 2 * m) / n, y = 10;
    let cesta = `M0 ${y - 8}L${m} ${y}`, zar = "";
    for (let i = 0; i < n; i++) {
      const x0 = m + i * d, x1 = x0 + d, xs = (x0 + x1) / 2;
      cesta += `Q${xs} ${y + 20} ${x1} ${y}`;
      zar += `<g class="zarovka ${i < krok ? "sviti" : ""} ${i === krok ? "ted" : ""}" style="--i:${i % 4}"><rect x="${xs - 3}" y="${y + 8}" width="6" height="7" rx="1.5"/><path d="M${xs} ${y + 14}c9 6 8 17 0 22c-8 -5 -9 -16 0 -22z"/></g>`;
    }
    cesta += `L${w} ${y - 8}`;
    retez.innerHTML = `<svg width="${w}" height="54" viewBox="0 0 ${w} 54"><path class="drat" d="${cesta}"/>${zar}</svg>`;
    retez.setAttribute("aria-label", "Hotovo " + Math.max(0, Math.min(krok, n)) + " z " + n);
  }
  new ResizeObserver(kresliRetez).observe(retez);

  function jdiNa(k) {
    if (k > 0 && k === krok + 1 && N.kroky[krok].typ === "hra") KRAJINA.prelet();
    if (k === 0) pocitejNe(0);
    krok = k; kresliRetez();
    KRAJINA.postup(Math.max(0, k) / (N.kroky.length + 1));
    if (k >= N.kroky.length) { uloz(k); return rozbaleni(); }
    uloz(k);
    const s = N.kroky[k], dal = function () { jdiNa(k + 1); };
    if (s.typ === "otazka") otazka(s, dal);
    else if (s.typ === "kviz") kviz(s, dal);
    else hra(s, dal);
  }

  /* ---------- úvod ---------- */
  function uvod() {
    const s = h("section", "uvod"), ulozeno = nacti();
    s.append(h("h1", "", N.uvod.nadpis), h("p", "perex", N.uvod.text));
    const v = h("div", "volby");
    const zacni = jmenovka(ulozeno ? "Pokračovat" : N.uvod.tlacitko, "ano");
    zacni.onclick = function () { ZVUK.start(); ZVUK.ano(); jdiNa(Math.min(ulozeno, N.kroky.length)); };
    v.append(zacni);
    if (ulozeno) {
      const znovu = jmenovka("Od začátku", "ne");
      znovu.onclick = function () { ZVUK.start(); ZVUK.ano(); jdiNa(0); };
      v.append(znovu);
    }
    s.append(v); ukaz(s);
  }

  /* ---------- otázka ANO / NE ---------- */
  function otazka(o, dal) {
    const s = h("section", "otazka"), nadpis = h("h2", "", o.text), hlaska = h("p", "hlaska"), volby = h("div", "volby");
    const ano = jmenovka("Ano", "ano"), ne = jmenovka("Ne", "ne");
    hlaska.setAttribute("aria-live", "polite");
    volby.append(ano, ne); s.append(nadpis, hlaska, volby);
    let pocet = 0, hotovo = false, casovac = 0;
    const posluchace = [];
    function naslouchej(kdo, co, fn) { kdo.addEventListener(co, fn); posluchace.push([kdo, co, fn]); }

    function rekni() {
      const t = (o.hlasky || [])[pocet % Math.max(1, (o.hlasky || []).length)];
      pocet++; pocitejNe(neKliku + 1);
      if (!t) return;
      hlaska.textContent = T(t);
      hlaska.classList.remove("nova"); void hlaska.offsetWidth; hlaska.classList.add("nova");
    }
    function souhlas() {
      if (hotovo) return;
      hotovo = true; ZVUK.ano();
      const r = ano.getBoundingClientRect();
      KRAJINA.konfetky(r.left + r.width / 2, r.top, 46);
      s.classList.add("odpovezeno");
      hlaska.textContent = T(o.poAno || ""); hlaska.classList.remove("nova"); void hlaska.offsetWidth; hlaska.classList.add("nova");
      casovac = setTimeout(dal, 1700);
    }
    ano.onclick = souhlas;

    const CHOVANI = {
      utika: function (konecPo) {
        let dx = 0, dy = 0, zamek = 0, spadlo = false;
        function domov() { const r = ne.getBoundingClientRect(), t = new DOMMatrix(getComputedStyle(ne).transform); return { x: r.left - t.e, y: r.top - t.f, w: ne.offsetWidth, v: ne.offsetHeight }; }
        function uskoc(mx, my) {
          if (hotovo || spadlo || performance.now() < zamek) return;
          zamek = performance.now() + 170;
          if (konecPo && pocet >= konecPo) return srazit();
          const d = domov(), a = ano.getBoundingClientRect(), q = nadpis.getBoundingClientRect();
          const W = document.documentElement.clientWidth, H = innerHeight;
          let nej = null, nejVzd = -1;
          for (let i = 0; i < 50; i++) {
            const x = 14 + Math.random() * Math.max(1, W - d.w - 28), y = 74 + Math.random() * Math.max(1, H - d.v - 92);
            const kryje = function (r, m) { return x < r.right + m && x + d.w > r.left - m && y < r.bottom + m && y + d.v > r.top - m; };
            if (kryje(a, 22) || kryje(q, 4)) continue;
            const vz = Math.min(520, Math.hypot(x + d.w / 2 - mx, y + d.v / 2 - my)) + Math.random() * 120;
            if (vz > nejVzd) { nejVzd = vz; nej = [x, y]; }
          }
          if (!nej) nej = [14, H - d.v - 18];
          dx = nej[0] - d.x; dy = nej[1] - d.y;
          ne.style.transform = `translate(${dx}px,${dy}px) rotate(${(Math.random() - 0.5) * 16}deg)`;
          ne.classList.add("utika"); ZVUK.uhyb(); rekni();
        }
        function srazit() {
          spadlo = true;
          const r = ne.getBoundingClientRect(), koule = h("div", "snehova");
          const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
          koule.style.cssText = `left:${cx}px;top:${cy}px`;
          s.appendChild(koule);
          hlaska.textContent = T(o.hlasky[o.hlasky.length - 1]);
          casovac = setTimeout(function () {
            koule.classList.add("plesk"); ZVUK.vedle();
            ne.style.setProperty("--dx", dx + "px"); ne.style.setProperty("--dy", dy + "px");
            ne.classList.add("spadlo"); ne.disabled = true;
          }, KRAJINA.klid ? 0 : 430);
        }
        naslouchej(window, "pointermove", function (e) {
          if (e.pointerType !== "mouse" || hotovo || spadlo) return;
          const d = domov(), l = d.x + dx, t = d.y + dy;
          const vx = Math.max(l - e.clientX, 0, e.clientX - l - d.w), vy = Math.max(t - e.clientY, 0, e.clientY - t - d.v);
          if (Math.hypot(vx, vy) < 46) uskoc(e.clientX, e.clientY);
        });
        naslouchej(ne, "pointerdown", function (e) { e.preventDefault(); uskoc(e.clientX, e.clientY); });
        naslouchej(ne, "click", function (e) { if (e.detail === 0) { const r = ne.getBoundingClientRect(); uskoc(r.left, r.top); } });
        naslouchej(window, "resize", function () { if (!spadlo) { dx = dy = 0; ne.style.transform = ""; } });
      },
      shodi: function () { CHOVANI.utika(Math.max(1, o.hlasky.length - 1)); },

      roste: function () {
        const texty = o.neTexty || ["Ne"]; let n = 0;
        ne.onclick = function () {
          if (hotovo) return;
          n++; ZVUK.uhyb(); rekni();
          ano.style.setProperty("--z", Math.min(2.6, 1 + n * 0.32));
          ne.style.setProperty("--z", Math.max(0.5, 1 - n * 0.1));
          popisek(ne, texty[Math.min(n, texty.length - 1)]);
          if (n > texty.length) ne.classList.add("zmizelo");
        };
      },

      prohazuje: function () {
        let zamek = 0;
        function prohod() {
          if (hotovo || performance.now() < zamek) return;
          zamek = performance.now() + 120;
          const a0 = ano.getBoundingClientRect(), b0 = ne.getBoundingClientRect();
          if (ano.nextSibling === ne) volby.insertBefore(ne, ano); else volby.insertBefore(ano, ne);
          [[ano, a0], [ne, b0]].forEach(function (p) {
            const r = p[0].getBoundingClientRect();
            if (p[0].animate && !KRAJINA.klid) p[0].animate([{ transform: `translate(${p[1].left - r.left}px,${p[1].top - r.top}px)` }, { transform: "none" }], { duration: 110, easing: "ease-out" });
          });
          ZVUK.uhyb(); rekni();
        }
        naslouchej(ne, "pointerenter", function (e) { if (e.pointerType === "mouse") prohod(); });
        naslouchej(ne, "pointerdown", function (e) { e.preventDefault(); prohod(); });
        naslouchej(ne, "click", function (e) { if (e.detail === 0) prohod(); });
      },

      meni: function () {
        let zmeneno = false;
        function zmen() {
          if (zmeneno || hotovo) return;
          zmeneno = true; popisek(ne, "Ano"); ne.classList.replace("ne", "ano"); ZVUK.uhyb(); rekni();
        }
        naslouchej(ne, "pointerenter", zmen); naslouchej(ne, "pointerdown", zmen); naslouchej(ne, "focus", zmen);
        ne.onclick = function () { zmen(); souhlas(); };
      }
    };
    (CHOVANI[o.ne] || CHOVANI.utika)();
    ukaz(s);
    uklid = function () { clearTimeout(casovac); posluchace.forEach(function (p) { p[0].removeEventListener(p[1], p[2]); }); };
  }

  /* ---------- kvíz ---------- */
  function kviz(k, dal) {
    let i = 0, casovac = 0;
    function dalsi() {
      const q = k.otazky[i], s = h("section", "kviz"), hlaska = h("p", "hlaska"), v = h("div", "odpovedi");
      hlaska.setAttribute("aria-live", "polite");
      s.append(h("p", "nadtitul", k.nadpis), h("h2", "", q.text), hlaska, v);
      let hotovo = false;
      q.odpovedi.forEach(function (o, j) {
        const b = jmenovka(o, "ne");
        b.onclick = function () {
          if (hotovo) return;
          if (j !== q.spravne) {
            b.disabled = true; b.classList.add("skrtnuta"); ZVUK.vedle();
            hlaska.textContent = T(q.vedle[j] || "Vedle.");
            hlaska.classList.remove("nova"); void hlaska.offsetWidth; hlaska.classList.add("nova");
            return;
          }
          hotovo = true; b.classList.replace("ne", "ano"); s.classList.add("odpovezeno"); ZVUK.ano();
          const r = b.getBoundingClientRect(); KRAJINA.konfetky(r.left + r.width / 2, r.top, 36);
          i++;
          hlaska.textContent = T(i < k.otazky.length ? "Správně!" : k.vyhra);
          casovac = setTimeout(i < k.otazky.length ? dalsi : dal, i < k.otazky.length ? 1100 : 2000);
        };
        v.append(b);
      });
      ukaz(s);
      uklid = function () { clearTimeout(casovac); };
    }
    dalsi();
  }

  /* ---------- rám pro minihry ---------- */
  function hra(n, dal) {
    const s = h("section", "hra"), ram = h("div", "ram"), deska = h("div", "deska deska-" + n.hra), skore = h("p", "skore");
    skore.setAttribute("aria-live", "polite");
    const hlava = h("div", "hlava");
    hlava.append(h("h2", "", n.nadpis), h("p", "", n.text));
    ram.append(h("div", "papir"), deska); s.append(hlava, skore, ram);
    function vzkaz(text, tlacitko, fn, dodatek) {
      const o = h("div", "vzkaz"), b = jmenovka(tlacitko, "ano");
      b.onclick = function () { o.remove(); fn(); };
      o.append(h("p", "", text)); if (dodatek) o.append(h("p", "dodatek", dodatek)); o.append(b); deska.append(o);
      /* ať se omylem neodklikne rozjetým mezerníkem nebo prstem */
      b.disabled = true; setTimeout(function () { b.disabled = false; b.focus({ preventScroll: true }); }, 450);
    }
    ukaz(s);
    uklid = HRY[n.hra](deska, n, {
      skore: function (t) { skore.textContent = t; },
      otres: function () {
        if (navigator.vibrate) navigator.vibrate(60);
        if (!KRAJINA.klid && ram.animate) ram.animate([0, -9, 8, -5, 3, 0].map(function (x) { return { transform: `translateX(${x}px)` }; }), { duration: 320 });
      },
      hotovo: function (dodatek) {
        ZVUK.vyhra();
        const r = deska.getBoundingClientRect(); KRAJINA.konfetky(r.left + r.width / 2, r.top + r.height * 0.4, 80);
        vzkaz(n.vyhra || "Hotovo.", "Pokračovat", dal, dodatek);
      },
      prohra: function (t, znovu) { ZVUK.vedle(); vzkaz(t, "Zkusit znovu", znovu); }
    });
  }

  /* ---------- rozbalení ---------- */
  function rozbaleni() {
    const R = N.rozbaleni, s = h("section", "rozbaleni"), pokyn = h("p", "hlaska", R.pokyny[0]);
    pokyn.setAttribute("aria-live", "polite");
    const b = h("button", "balik"); b.type = "button"; b.setAttribute("aria-label", "Rozbalit dárek");
    b.innerHTML = `<svg viewBox="0 0 320 300" aria-hidden="true">
      <g class="zare"><path d="M60 120L10 -60H310L260 120Z" fill="url(#svetlo)"/></g>
      <defs><linearGradient id="svetlo" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#ffe9b3" stop-opacity=".95"/><stop offset="1" stop-color="#ffe9b3" stop-opacity="0"/></linearGradient></defs>
      <g class="krabice"><path d="M46 128h228v150H46z" fill="#8fb0e3"/><path d="M46 128h228v22H46z" fill="#6f93cf"/>
        <g fill="#f4f7fc">${[[78, 184], [122, 226], [78, 254], [206, 184], [244, 220], [212, 256]].map(function (p) { return `<path d="M${p[0]} ${p[1] - 10}l2.6 7.4 7.4 2.6 -7.4 2.6 -2.6 7.4 -2.6 -7.4 -7.4 -2.6 7.4 -2.6z"/>`; }).join("")}</g></g>
      <g class="stuha"><path d="M144 128h32v150h-32z" fill="#c5304a"/></g>
      <g class="viko"><path d="M32 92h256v44H32z" fill="#a9c4ee"/><path d="M32 126h256v10H32z" fill="#7c9fd8"/></g>
      <g class="stuha"><path d="M144 92h32v44h-32z" fill="#d8405b"/></g>
      <g class="masle"><path d="M160 92Q104 92 88 58Q92 26 124 38Q150 50 160 92Z" fill="#d8405b"/><path d="M160 92Q216 92 232 58Q228 26 196 38Q170 50 160 92Z" fill="#c5304a"/><path d="M160 92Q126 82 112 60Q126 54 160 92Z" fill="#9f2138"/><path d="M160 92Q194 82 208 60Q194 54 160 92Z" fill="#9f2138"/><path d="M146 78h28v24h-28z" fill="#e9566e"/></g>
    </svg>`;
    s.append(h("h2", "", R.nadpis), pokyn, b);
    const predem = new Image(); predem.src = N.darek.obrazek;
    let k = 0, zamek = false, casovac = 0;
    b.onclick = function () {
      if (zamek) return;
      zamek = true; k++; b.classList.add("k" + k);
      if (k < 3) { ZVUK.cink(k * 2); pokyn.textContent = T(R.pokyny[k]); casovac = setTimeout(function () { zamek = false; }, 500); }
      else {
        pokyn.textContent = ""; ZVUK.vyhra(); document.body.classList.add("zableskne");
        casovac = setTimeout(function () { finale(); setTimeout(function () { document.body.classList.remove("zableskne"); }, 500); }, KRAJINA.klid ? 100 : 1250);
      }
    };
    ukaz(s);
    uklid = function () { clearTimeout(casovac); };
  }

  /* ---------- dárek: nejdřív zamrzlý, po setření námrazy se odhalí ---------- */
  function finale() {
    const D = N.darek, s = h("section", "finale zamrzle"), naklon = h("div", "naklon"), ram = h("figure", "ram");
    krok = N.kroky.length; KRAJINA.postup(1);
    const obal = h("div", "obal"), img = h("img"); img.src = D.obrazek; img.alt = ""; img.width = 1456; img.height = 1076;
    obal.append(img);
    const cap = h("figcaption"); cap.append(h("strong", "", D.jmeno), h("span", "", D.popis));
    ram.append(h("div", "papir"), obal, cap); naklon.append(ram);
    const nadpis = h("h1", "", D.zamrzly), pod = h("p", "hlaska", D.setri), casy = [];
    pod.setAttribute("aria-live", "polite");
    s.append(nadpis, naklon, pod);
    const znovu = h("button", "znovu", "Projít si to celé znovu"); znovu.type = "button";
    znovu.onclick = function () { jdiNa(0); };
    const pomoz = h("button", "znovu", "Setřít to za mě"); pomoz.type = "button";
    s.append(pomoz);
    const led = NAMRAZA(obal, function () {
      uloz(null); ZVUK.fanfara();
      s.classList.remove("zamrzle"); s.classList.add("odhaleno");
      img.alt = D.jmeno + ", " + D.popis;
      nadpis.textContent = T(D.nadpis);
      pod.textContent = T(D.vzkaz + (N.podpis ? " " + N.podpis : ""));
      pomoz.replaceWith(h("p", "bilance", neKliku ? D.bilance.replace("{pocet}", neKliku) : D.bilanceNula), znovu);
      nadpis.focus({ preventScroll: true });
      [0, 700, 1600, 2800].forEach(function (t, i) {
        casy.push(setTimeout(function () { KRAJINA.konfetky(innerWidth * [0.5, 0.2, 0.8, 0.5][i], innerHeight * 0.55, 90); }, t));
      });
    });
    pomoz.onclick = led.dokonci;
    ukaz(s);
    function tah(e) {
      if (KRAJINA.klid || s.classList.contains("zamrzle") || e.pointerType !== "mouse") return;
      naklon.style.transform = `rotateY(${(e.clientX / innerWidth - 0.5) * 14}deg) rotateX(${(0.5 - e.clientY / innerHeight) * 10}deg)`;
      naklon.style.setProperty("--lesk", (e.clientX / innerWidth * 100) + "%");
    }
    addEventListener("pointermove", tah);
    uklid = function () { casy.forEach(clearTimeout); removeEventListener("pointermove", tah); };
  }

  /* ---------- start ---------- */
  if (!window.obnovuju) try { sessionStorage.removeItem("darek-pokus"); } catch (e) {}
  const zvuk = document.getElementById("zvuk");
  function popisZvuku(z) { zvuk.textContent = z ? "Zvuk zapnutý" : "Zvuk vypnutý"; zvuk.setAttribute("aria-pressed", z); }
  popisZvuku(ZVUK.jeZapnuto());
  zvuk.onclick = function () { popisZvuku(ZVUK.prepni()); };

  const primo = new URLSearchParams(location.search).get("krok");
  if (primo) { addEventListener("pointerdown", ZVUK.start, { once: true }); jdiNa(Math.max(0, Math.min(N.kroky.length, parseInt(primo, 10) - 1 || 0))); }
  else uvod();
})();
