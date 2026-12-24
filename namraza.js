/* Námraza přes obrázek dárku: stírá se prstem nebo myší.
   Kolik je setřeno, se počítá na hrubé mřížce, takže se nemusí číst pixely. */
window.NAMRAZA = function (kam, hotovo) {
  const W = 1000, H = 739, SL = 25, RA = 18, STACI = 0.55;
  const el = document.createElement("canvas"); el.className = "namraza"; el.width = W; el.height = H;
  const c = el.getContext("2d");
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#eaf2fc"); g.addColorStop(0.5, "#c3d7f3"); g.addColorStop(1, "#e3edfa");
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  /* ledové květy rostou od okrajů */
  c.lineCap = "round";
  function kvet(x, y, u, d, w) {
    if (d < 9) return;
    const x2 = x + Math.cos(u) * d, y2 = y + Math.sin(u) * d;
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke();
    for (let i = 1; i <= 3; i++) {
      const t = i / 3.4, q = d * 0.42 * (1.15 - t);
      kvet(x + (x2 - x) * t, y + (y2 - y) * t, u + 0.85, q, w * 0.6);
      kvet(x + (x2 - x) * t, y + (y2 - y) * t, u - 0.85, q, w * 0.6);
    }
  }
  for (let i = 0; i < 30; i++) {
    const s = i % 4, r = Math.random();
    const b = [[r * W, 0, Math.PI / 2], [W, r * H, Math.PI], [r * W, H, -Math.PI / 2], [0, r * H, 0]][s];
    c.strokeStyle = i % 3 ? "rgba(255,255,255,.75)" : "rgba(140,172,220,.45)";
    kvet(b[0], b[1], b[2] + (Math.random() - 0.5) * 0.9, 130 + Math.random() * 190, 5);
  }
  c.fillStyle = "#fff";
  for (let i = 0; i < 260; i++) { c.globalAlpha = Math.random() * 0.8; c.beginPath(); c.arc(Math.random() * W, Math.random() * H, Math.random() * 3.4, 0, 6.3); c.fill(); }
  c.globalAlpha = 1; c.globalCompositeOperation = "destination-out"; c.lineWidth = 120; c.lineJoin = "round";

  const mrizka = new Uint8Array(SL * RA); let setreno = 0, posl = null, konec = false, zvuk = 0;
  function oznac(x, y) {
    for (let j = 0; j < RA; j++) for (let i = 0; i < SL; i++) {
      const k = j * SL + i;
      if (!mrizka[k] && Math.hypot((i + 0.5) * W / SL - x, (j + 0.5) * H / RA - y) < 60) { mrizka[k] = 1; setreno++; }
    }
  }
  function dokonci() {
    if (konec) return;
    konec = true; el.classList.add("roztalo"); setTimeout(function () { el.remove(); }, 900); hotovo();
  }
  function tah(e) {
    if (konec || (e.pointerType === "mouse" ? !e.buttons : e.type === "pointermove" && !posl)) { posl = null; return; }
    const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
    const a = posl || { x: x - 0.1, y: y };
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(x, y); c.stroke();
    const kroku = Math.max(1, Math.ceil(Math.hypot(x - a.x, y - a.y) / 40));
    for (let i = 1; i <= kroku; i++) oznac(a.x + (x - a.x) * i / kroku, a.y + (y - a.y) * i / kroku);
    posl = { x: x, y: y };
    if (performance.now() - zvuk > 110) { zvuk = performance.now(); ZVUK.led(); }
    if (setreno / mrizka.length >= STACI) dokonci();
  }
  function pust() { posl = null; }
  el.addEventListener("pointerdown", function (e) { try { el.setPointerCapture(e.pointerId); } catch (x) {} tah(e); });
  el.addEventListener("pointermove", tah);
  el.addEventListener("pointerup", pust); el.addEventListener("pointercancel", pust);
  kam.appendChild(el);
  return { dokonci: dokonci };
};
