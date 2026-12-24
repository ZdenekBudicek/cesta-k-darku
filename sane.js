/* Minihra: dovez dárek domů. Držením saně stoupají, po puštění klesají.
   Prohrát se dá jen na chvíli, po pádu se pokračuje kousek před místem nárazu. */
HRY.sane = function (deska, n, api) {
  const P = HRY.pomoc, H = 420, W = deska.clientWidth > deska.clientHeight * 1.2 ? 672 : 390;
  const p = P.platno(deska, W, H), c = p.c, jiskry = P.jiskry();
  const DELKA = n.delka || 5200, SX = W * 0.27, ROZESTUP = 310, zem = H - 34;
  const s = HRY.stav = { y: H * 0.4, vy: 0, ujeto: 0, zivoty: 3, drzi: false, bezi: false, konec: false, pristava: false, chrani: 0, hvezdy: 0, prekazky: [], sbirka: [], SX: SX, H: H };

  const napoveda = document.createElement("p");
  napoveda.className = "napoveda";
  napoveda.textContent = P.dotyk ? "Podrž prst a saně stoupají" : "Drž myš nebo mezerník a saně stoupají";
  deska.appendChild(napoveda);

  /* trať: komíny zdola a mraky shora; hvězda před každým ukazuje bezpečnou výšku */
  for (let x = W + 160, i = 0; x < DELKA - 260; x += ROZESTUP, i++) {
    const komin = Math.random() < 0.55;
    const v = komin ? 85 + Math.random() * Math.min(80, 25 + i * 6) : 60 + Math.random() * Math.min(70, 25 + i * 6);
    s.prekazky.push({ x: x, komin: komin, v: v, w: komin ? 46 : 104 });
    s.sbirka.push({ x: x - 95, y: komin ? (40 + zem - v) / 2 : (v + zem) / 2, vzata: false });
  }

  function pocitej() { api.skore("Domů zbývá " + Math.max(0, Math.ceil((DELKA - s.ujeto) / 10)) + " m"); }
  function stisk(ano) {
    if (s.konec) return;
    s.drzi = ano;
    if (ano && !s.bezi) { s.bezi = true; napoveda.hidden = true; }
  }
  function naraz() {
    s.zivoty--; s.chrani = 1.6; s.vy = -120;
    api.otres(); jiskry.pridej(SX, s.y, "#f4f7fc", 18);
    if (s.zivoty > 0) { ZVUK.vedle(); return; }
    s.konec = true; s.drzi = false;
    api.prohra("Saně to nezvládly. Dárek je ale celý, pokračuješ skoro odtud.", function () {
      s.zivoty = 3; s.konec = false; s.bezi = false; s.vy = 0; s.y = H * 0.4; s.chrani = 1.6;
      s.ujeto = Math.max(0, s.ujeto - 260); napoveda.hidden = false; pocitej();
    });
  }

  function hvezda(x, y, r, barva) {
    c.fillStyle = barva; c.beginPath();
    for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.38 : r, u = i * Math.PI / 4; c.lineTo(x + Math.sin(u) * q, y - Math.cos(u) * q); }
    c.closePath(); c.fill();
  }
  function kopec(posun, y, vyska, barva) {
    c.fillStyle = barva; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W + 12; x += 12) c.lineTo(x, y + Math.sin((x + posun) / 105) * vyska + Math.sin((x + posun) / 47) * vyska * 0.35);
    c.lineTo(W + 12, H); c.fill();
  }
  function domek(x, y) {
    const g = c.createRadialGradient(x, y - 40, 10, x, y - 40, 150);
    g.addColorStop(0, "rgba(255,217,138,.7)"); g.addColorStop(1, "rgba(255,217,138,0)");
    c.fillStyle = g; c.fillRect(x - 150, y - 190, 300, 300);
    c.fillStyle = "#f7f9fd"; c.fillRect(x - 55, y - 60, 110, 70);
    c.fillStyle = "#5d7fb9"; c.beginPath(); c.moveTo(x - 72, y - 55); c.lineTo(x, y - 118); c.lineTo(x + 72, y - 55); c.fill();
    c.fillStyle = "#ffcf6b"; c.fillRect(x - 42, y - 42, 24, 24); c.fillRect(x + 18, y - 42, 24, 24);
    c.fillStyle = "#c5304a"; c.fillRect(x - 10, y - 32, 20, 42);
  }
  function sob(cas) {
    const k = Math.sin(cas * 11) * 5;
    c.strokeStyle = "#8a5a3c"; c.lineWidth = 4; c.lineCap = "round";
    c.beginPath(); c.moveTo(42, 5); c.lineTo(36 + k, 20); c.moveTo(48, 5); c.lineTo(50 - k, 20); c.moveTo(62, 4); c.lineTo(58 + k, 19); c.moveTo(66, 3); c.lineTo(71 - k, 18); c.stroke();
    c.fillStyle = "#a9714a"; c.beginPath(); c.ellipse(54, 0, 17, 9, -0.06, 0, 6.3); c.fill();
    c.beginPath(); c.moveTo(62, 0); c.lineTo(72, -18); c.lineTo(80, -14); c.lineTo(70, 4); c.fill();
    c.beginPath(); c.ellipse(80, -17, 9, 6, 0.25, 0, 6.3); c.fill();
    c.strokeStyle = "#e8d3b8"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(75, -22); c.lineTo(70, -36); c.moveTo(72, -30); c.lineTo(64, -33); c.moveTo(78, -23); c.lineTo(80, -37); c.moveTo(79, -31); c.lineTo(86, -36); c.stroke();
    c.fillStyle = "#e9566e"; c.beginPath(); c.arc(88, -15, 3.6, 0, 6.3); c.fill();
    c.fillStyle = "#16294f"; c.beginPath(); c.arc(80, -19, 1.5, 0, 6.3); c.fill();
  }
  function saneKresli(cas) {
    c.save(); c.translate(SX, s.y + Math.sin(cas * 4) * 1.5); c.rotate(Math.max(-0.24, Math.min(0.24, s.vy / 900)));
    if (s.chrani > 0 && Math.sin(cas * 34) > 0.2) c.globalAlpha = 0.35;
    c.strokeStyle = "#dfe9f9"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(24, 4, 42, -2); c.stroke();
    c.fillStyle = "#8fb0e3"; c.fillRect(-32, -29, 24, 20); c.fillStyle = "#ffcf6b"; c.fillRect(-22, -29, 5, 20); c.fillRect(-32, -21, 24, 4);
    c.beginPath(); c.ellipse(-24, -32, 5, 3, 0.5, 0, 6.3); c.ellipse(-15, -32, 5, 3, -0.5, 0, 6.3); c.fill();
    c.fillStyle = "#c5304a"; c.beginPath(); c.moveTo(-46, -22); c.quadraticCurveTo(-38, -10, -22, -10); c.lineTo(0, -10); c.quadraticCurveTo(8, -12, 8, -20); c.quadraticCurveTo(15, 6, -8, 8); c.lineTo(-34, 8); c.quadraticCurveTo(-47, 4, -46, -22); c.fill();
    c.strokeStyle = "#ffcf6b"; c.lineWidth = 3; c.beginPath(); c.moveTo(-44, 16); c.lineTo(8, 16); c.quadraticCurveTo(18, 15, 16, 6); c.moveTo(-32, 8); c.lineTo(-32, 16); c.moveTo(-4, 8); c.lineTo(-4, 16); c.stroke();
    sob(cas); c.restore();
  }

  const stop = P.smycka(function (dt, cas) {
    if (s.bezi && !s.konec) {
      s.chrani = Math.max(0, s.chrani - dt);
      if (!s.pristava) {
        const rychlost = 160 + 45 * s.ujeto / DELKA;
        s.ujeto += rychlost * dt;
        s.vy = Math.max(-215, Math.min(215, s.vy + (s.drzi ? -640 : 520) * dt));
        s.y += s.vy * dt;
        if (s.y < 40) { s.y = 40; s.vy = Math.max(0, s.vy); }
        if (s.y > zem - 18) { s.y = zem - 18; s.vy = -60; }
        if (s.chrani <= 0) for (const q of s.prekazky) {
          const x = q.x - s.ujeto;
          if (x > SX + 72 + q.w / 2 || x < SX - 30 - q.w / 2) continue;
          if (q.komin ? s.y + 6 > zem - q.v : s.y - 16 < q.v - 8) { naraz(); break; }
        }
        for (const h of s.sbirka) {
          const x = h.x - s.ujeto;
          if (!h.vzata && x > SX - 46 && x < SX + 92 && Math.abs(h.y - s.y) < 34) { h.vzata = true; s.hvezdy++; ZVUK.cink(s.hvezdy); jiskry.pridej(x, h.y, "#ffcf6b", 10); }
        }
        if (Math.random() < dt * 26) jiskry.stopa(SX - 44, s.y + 10);
        pocitej();
        if (s.ujeto >= DELKA) { s.pristava = true; s.ujeto = DELKA; }
      } else {
        s.y += (zem - 18 - s.y) * Math.min(1, dt * 3.2); s.vy *= 0.92;
        if (Math.abs(zem - 18 - s.y) < 2) { s.konec = true; api.hotovo("Cestou jsi posbírala " + s.hvezdy + " z " + s.sbirka.length + " hvězd."); }
      }
    }
    const nebe = c.createLinearGradient(0, 0, 0, H); nebe.addColorStop(0, "#132346"); nebe.addColorStop(1, "#4a6fb0");
    c.fillStyle = nebe; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { c.globalAlpha = 0.4 + 0.4 * Math.sin(cas * 2 + i); c.fillStyle = "#fff"; c.fillRect(((i * 97 - s.ujeto * 0.06) % W + W) % W, (i * 53) % 210, 2, 2); }
    c.globalAlpha = 1;
    kopec(s.ujeto * 0.25, H - 110, 24, "#3f63a3"); kopec(s.ujeto * 0.5 + 300, H - 72, 16, "#6d92cf");
    for (const h of s.sbirka) if (!h.vzata) { const x = h.x - s.ujeto; if (x > -20 && x < W + 20) hvezda(x, h.y, 13 + Math.sin(cas * 5 + h.x) * 1.5, "#ffcf6b"); }
    for (const q of s.prekazky) {
      const x = q.x - s.ujeto; if (x < -90 || x > W + 90) continue;
      if (q.komin) {
        const y = zem - q.v;
        c.fillStyle = "#93475a"; c.fillRect(x - 20, y, 40, q.v + 6);
        c.strokeStyle = "#7a3547"; c.lineWidth = 2; c.beginPath();
        for (let r = y + 24; r < zem; r += 15) { c.moveTo(x - 20, r); c.lineTo(x + 20, r); } c.stroke();
        c.fillStyle = "#f4f7fc"; c.beginPath(); c.moveTo(x - 25, y + 12); c.lineTo(x - 25, y); c.quadraticCurveTo(x, y - 12, x + 25, y); c.lineTo(x + 25, y + 12);
        c.quadraticCurveTo(x + 16, y + 20, x + 8, y + 12); c.quadraticCurveTo(x, y + 22, x - 9, y + 12); c.quadraticCurveTo(x - 17, y + 19, x - 25, y + 12); c.fill();
      } else {
        c.strokeStyle = "rgba(244,247,252,.45)"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, q.v - 40); c.stroke();
        c.fillStyle = "#c7d8f2"; c.beginPath(); c.arc(x - 30, q.v - 20, 20, 0, 6.3); c.arc(x, q.v - 32, 28, 0, 6.3); c.arc(x + 30, q.v - 20, 20, 0, 6.3); c.fill(); c.fillRect(x - 30, q.v - 22, 60, 22);
      }
    }
    kopec(s.ujeto, zem + 6, 4, "#f1f5fc");
    const xd = DELKA + SX + 165 - s.ujeto; if (xd < W + 170) domek(xd, zem + 4);
    jiskry.kresli(c, dt); saneKresli(cas);
    /* postup a životy */
    c.fillStyle = "rgba(13,26,54,.55)"; c.fillRect(14, 14, W - 118, 6); c.fillStyle = "#ffcf6b"; c.fillRect(14, 14, (W - 118) * Math.min(1, s.ujeto / DELKA), 6);
    for (let i = 0; i < 3; i++) hvezda(W - 74 + i * 25, 18, 10, i < s.zivoty ? "#e9566e" : "rgba(13,26,54,.55)");
  });

  function dolu(e) { if (e.target.closest && e.target.closest("button")) return; stisk(true); }
  function nahoru() { stisk(false); }
  function klavesa(e) {
    if (e.code !== "Space" && e.code !== "ArrowUp" && e.code !== "KeyW") return;
    if (e.target.closest && e.target.closest("button")) return;
    e.preventDefault(); stisk(e.type === "keydown");
  }
  const U = [["pointerdown", dolu], ["pointerup", nahoru], ["pointercancel", nahoru], ["blur", nahoru], ["keydown", klavesa], ["keyup", klavesa]];
  U.forEach(function (u) { addEventListener(u[0], u[1]); });
  pocitej();
  return function () { stop(); p.konec(); U.forEach(function (u) { removeEventListener(u[0], u[1]); }); };
};
