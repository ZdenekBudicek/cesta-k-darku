/* Zvuky a hrací strojek. Všechno se počítá přímo v prohlížeči, žádné nahrávky. */
(function () {
  let ctx = null, hlavni = null, hudba = null, casovac = 0;
  let zapnuto = true;
  try { zapnuto = localStorage.getItem("darek-zvuk") !== "ne"; } catch (e) {}

  function start() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      hlavni = ctx.createGain();
      hlavni.gain.value = zapnuto ? 1 : 0;
      hlavni.connect(ctx.destination);
      hudba = ctx.createGain();
      hudba.gain.value = 0.5;
      hudba.connect(hlavni);
      koleda();
    }
    if (ctx.state !== "running") ctx.resume();   /* iOS zná i stav "interrupted" */
  }

  function ton(freq, za, delka, hlasitost, tvar, kam) {
    if (!ctx) return;
    const t = ctx.currentTime + (za || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tvar || "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(hlasitost, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delka);
    o.connect(g); g.connect(kam || hlavni);
    o.start(t); o.stop(t + delka + 0.05);
  }
  function zvonek(freq, za, hlasitost, kam) {
    ton(freq, za, 1.4, hlasitost, "sine", kam);
    ton(freq * 3.01, za, 0.5, hlasitost * 0.22, "sine", kam);
  }

  /* Tichá noc (F. X. Gruber, 1818): [tón, délka v osminách] */
  const N = { D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, C4: 261.63 };
  const MELODIE = [
    ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6], ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["D5", 4], ["D5", 2], ["B4", 6], ["C5", 4], ["C5", 2], ["G4", 6],
    ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2], ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["A4", 4], ["A4", 2], ["C5", 3], ["B4", 1], ["A4", 2], ["G4", 3], ["A4", 1], ["G4", 2], ["E4", 6],
    ["D5", 4], ["D5", 2], ["F5", 3], ["D5", 1], ["B4", 2], ["C5", 6], ["E5", 6],
    ["C5", 3], ["G4", 1], ["E4", 2], ["G4", 3], ["F4", 1], ["D4", 2], ["C4", 10], [null, 8]
  ];
  let nota = 0, dalsiCas = 0;
  function koleda() {
    if (!dalsiCas) dalsiCas = ctx.currentTime + 0.4;
    while (dalsiCas < ctx.currentTime + 1.2) {
      const [n, d] = MELODIE[nota];
      if (n) zvonek(N[n] * 2, Math.max(0, dalsiCas - ctx.currentTime), 0.05, hudba);
      dalsiCas += d * 0.27;
      nota = (nota + 1) % MELODIE.length;
    }
    casovac = setTimeout(koleda, 400);
  }

  document.addEventListener("visibilitychange", function () {
    if (!ctx) return;
    if (document.hidden) { clearTimeout(casovac); ctx.suspend(); }
    else ctx.resume().then(function () { clearTimeout(casovac); koleda(); });
  });

  window.ZVUK = {
    start: start,
    jeZapnuto: function () { return zapnuto; },
    prepni: function () {
      zapnuto = !zapnuto;
      try { localStorage.setItem("darek-zvuk", zapnuto ? "ano" : "ne"); } catch (e) {}
      start();
      if (ctx) hlavni.gain.setTargetAtTime(zapnuto ? 1 : 0, ctx.currentTime, 0.04);
      return zapnuto;
    },
    cink: function (i) { zvonek([523, 587, 659, 784, 880, 1047][(i || 0) % 6], 0, 0.16); },
    ozdoba: function (i) { zvonek([392, 494, 587, 698, 880][i % 5], 0, 0.2); },
    led: function () { ton(1700 + Math.random() * 1400, 0, 0.07, 0.018, "triangle"); },
    vedle: function () { ton(196, 0, 0.22, 0.12, "triangle"); ton(147, 0.12, 0.3, 0.12, "triangle"); },
    uhyb: function () { ton(700, 0, 0.09, 0.06, "triangle"); ton(980, 0.05, 0.1, 0.05, "triangle"); },
    karta: function () { ton(330, 0, 0.07, 0.07, "triangle"); },
    ano: function () { [523, 659, 784].forEach(function (f, i) { zvonek(f, i * 0.09, 0.13); }); },
    vyhra: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { zvonek(f, i * 0.11, 0.14); }); },
    fanfara: function () {
      [392, 523, 659, 784, 1047, 1319, 1568].forEach(function (f, i) { zvonek(f, i * 0.12, 0.15); });
      [523, 659, 784, 1047].forEach(function (f) { zvonek(f, 1.0, 0.11); });
    }
  };
})();
