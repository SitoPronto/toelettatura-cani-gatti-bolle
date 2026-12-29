/* Il gatto: seduto sul bordo della sezione (a 880), con la coda che pende, si lecca una zampa.
   Qui t=1 è il pelo liscio e t=0 il pelo gonfio. Centro a 500. */
(function () {
  'use strict';
  const { G, limita, ovale, tondo } = Pelo, { fra, ciocca, zona, n1 } = Pelo.fabbrica(23);
  const ROSSO = ['#ec8b3c', '#f0964a', '#e88233', '#f3a058'], RIGA = ['#c05a18', '#b2500f', '#cc6620'];
  const PANNA = ['#fff6ea', '#fdeedb', '#ffffff', '#f8e4cc'], OMBRA = ['#df7a2b', '#d97325', '#e4842f'];
  const LINEA = 'rgba(74,28,8,.3)', SCURO = '#3a1a0c';
  const tra = (a, b, u) => a + (b - a) * u, morbido = u => { u = limita(u, 0, 1); return u * u * (3 - 2 * u); };

  // pelo corto: gonfio si alza verso 'fuori' (gradi) e si allunga
  function pelo(x, y, gradi, L, w, colori, fuori, forza = 1) {
    const c = ciocca(x, y, gradi, L, w, colori, .12);
    let d = (fuori - gradi) % 360; if (d > 180) d -= 360; if (d < -180) d += 360;
    c.da = d * G * .8 * forza + fra(-.35, .35) * forza; c.db = fra(-.3, .3); c.kl = fra(.55, 1.05) * forza; c.t = 1; c.passo = 10;
    return c;
  }
  const largo = y => 88 + 92 * morbido((y - 440) / 400);          // mezza larghezza del corpo
  const righe = (x, y) => Math.sin((y + Math.abs(x - 500) * .55 + n1(x / 50, y / 50) * 9) / 15.5) > .42;

  const corpo = zona(315, 685, 470, 850, 20, 16, (x, y) => Math.abs(x - 500) < largo(y), (x, y) => {
    const u = (x - 500) / largo(y);
    return pelo(x, y, 90 - u * 26, Math.min(50, 876 - y), 19, Math.abs(u) > .34 && righe(x, y) ? RIGA : Math.abs(u) > .8 ? OMBRA : ROSSO, 90 - u * 92);
  });
  const coscia = s => zona(500 + s * 122 - 86, 500 + s * 122 + 86, 700, 846, 20, 16, ovale(500 + s * 122, 790, 82, 86), (x, y) => {
    const u = (x - 500 - s * 122) / 82;
    return pelo(x, y, 90 - u * 38 - s * 8, Math.min(48, 872 - y), 19, Math.sin((y + u * u * 34) / 15) > .5 ? RIGA : s * u > .7 ? OMBRA : ROSSO, 90 - s * 78);
  });
  const zampa = zona(414, 486, 590, 858, 17, 15, (x, y) => Math.abs(x - 450) < 34 - (y - 590) * .03, (x, y) =>
    pelo(x, y, 90 - (x - 450) * .2, 44, 17, y > 772 ? PANNA : Math.sin(y / 14) > .55 ? RIGA : ROSSO, 90 - (x - 450) * 1.6, .7));
  const petto = zona(440, 566, 452, 660, 19, 15, ovale(500, 530, 62, 132), (x, y) =>
    pelo(x, y, 90 - (x - 500) * .3, 56, 19, PANNA, 90 - (x - 500) * .8, .8));

  // testa: il pelo parte dal naso e va verso l'esterno
  const testa = zona(326, 674, 190, 470, 18, 15, (x, y) => ovale(500, 330, 168, 134)(x, y) || ovale(500, 372, 158, 92)(x, y), (x, y) => {
    const a = Math.atan2(y - 372, (x - 500) * .9) / G, q = Math.abs(x - 500);
    const muso = ovale(500, 412, 84, 56)(x, y) || (q < 15 && y > 300 && y < 380);
    const emme = y < 276 && (q < 9 || Math.abs(q - 38) < 9 || Math.abs(q - 74 - (276 - y) * .12) < 9);
    const guancia = q > 108 && (Math.abs(y - 350 - (q - 108) * .16) < 8 || Math.abs(y - 392 - (q - 108) * .3) < 8);
    return pelo(x, y, a, muso ? 34 : 46, 18, muso ? PANNA : emme || guancia ? RIGA : q > 140 ? OMBRA : ROSSO, a, .9);
  }).sort((a, b) => Math.hypot(b.x - 500, b.y - 372) - Math.hypot(a.x - 500, a.y - 372));

  // zampa alzata: dal gomito (646, 672) alla bocca (566, 452); il pelo va verso la zampina
  const braccio = [];
  for (let i = 0; i < 118; i++) {
    const u = 1 - i / 117, q = fra(-1, 1), x = tra(640, 570, u), y = tra(676, 474, u), l = tra(36, 27, u);
    const gr = Math.atan2(474 - 676, 570 - 640) / G;
    braccio.push(pelo(x + q * l * .95, y + q * l * .33, gr + q * 10, 42, 17, u > .72 ? PANNA : Math.sin(u * 21) > .55 ? RIGA : ROSSO, gr + q * 85, .7));
  }
  const spalla = zona(540, 676, 560, 702, 19, 15, ovale(606, 640, 58, 66), (x, y) => pelo(x, y, 62, 46, 18, righe(x, y) ? RIGA : ROSSO, 20, .8));

  /* coda: parte dietro il fianco, scavalca il bordo e pende; la punta dondola */
  const stato = { occhi: 0, pupilla: .35, orecchie: 0, testa: .1, lingua: 1, coda: 0, trema: 0, sguardo: { x: 0, y: 0 } };
  const P = [[610, 838], [800, 772], [842, 1010], [724, 1116]];
  function lungoCoda(u) {
    const v = 1 - u, b = [v * v * v, 3 * v * v * u, 3 * v * u * u, u * u * u], d = [-3 * v * v, 3 * v * v - 6 * v * u, 6 * v * u - 3 * u * u, 3 * u * u];
    let x = 0, y = 0, dx = 0, dy = 0;
    P.forEach((p, i) => { x += p[0] * b[i]; y += p[1] * b[i]; dx += p[0] * d[i]; dy += p[1] * d[i]; });
    const s = stato.coda * u * u;
    return { x: x + s * 90, y: y + Math.abs(s) * -14, a: Math.atan2(dy, dx) - s * .55 };
  }
  const coda = [];
  for (let i = 0; i < 190; i++) {
    const u = 1 - i / 189, q = fra(-1, 1);
    const c = pelo(0, 0, q * 14, 50, 19, u > .88 || Math.sin(u * 44) > .4 ? RIGA : ROSSO, q > 0 ? 88 : -88, 1.15);
    c.u = u; c.q = q; c.a0 = c.a; coda.push(c);
  }
  function posaCoda() {
    for (const c of coda) { const p = lungoCoda(c.u), l = 25 * Math.min(1, .55 + (1 - c.u) * 3) * c.q; c.x = p.x - Math.sin(p.a) * l; c.y = p.y + Math.cos(p.a) * l; c.a = p.a + c.a0; }
  }
  posaCoda();
  const animaCoda = k => {   // l'anima della coda, sotto il pelo
    k.lineCap = 'round'; k.strokeStyle = '#d97325';
    for (let i = 0; i < 22; i++) { const a = lungoCoda(i / 22), b = lungoCoda((i + 1) / 22); k.lineWidth = 44 - i * .9; k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.stroke(); }
  };

  /* ---- parti disegnate senza pelo ---- */
  const giraTesta = k => { k.translate(500, 440); k.rotate(stato.testa); k.translate(-500, -440); };
  function sagoma(k) {
    k.beginPath(); k.moveTo(500 - largo(440), 440);
    for (let y = 460; y <= 876; y += 16) k.lineTo(500 - largo(y), y);
    for (let y = 876; y >= 440; y -= 16) k.lineTo(500 + largo(y), y);
    k.fillStyle = '#df7a2b'; k.fill();
  }
  function piede(k, x, y, l, h) {
    tondo(k, x, y + 4, l, h, '#d9b48f'); tondo(k, x, y, l - 2, h - 2, '#fff6ea');
    k.strokeStyle = 'rgba(74,28,8,.45)'; k.lineWidth = 3.4; k.lineCap = 'round';
    for (const s of [-1, 1]) { k.beginPath(); k.moveTo(x + s * l * .28, y + h * .2); k.lineTo(x + s * l * .32, y + h * .8); k.stroke(); }
  }
  function orecchio(k, s) {
    k.save(); k.translate(500 + s * 104, 236); k.rotate(s * stato.orecchie * .75); k.scale(1, 1 - stato.orecchie * .22);
    const fuori = () => { k.beginPath(); k.moveTo(-s * 62, 6); k.quadraticCurveTo(-s * 12, -84, s * 34, -112); k.quadraticCurveTo(s * 74, -40, s * 58, 62); k.closePath(); };
    fuori(); k.fillStyle = '#e07b2c'; k.fill(); k.lineWidth = 3; k.strokeStyle = 'rgba(74,28,8,.4)'; k.stroke();
    k.beginPath(); k.moveTo(-s * 26, 2); k.quadraticCurveTo(0, -56, s * 28, -80); k.quadraticCurveTo(s * 50, -24, s * 42, 40); k.closePath(); k.fillStyle = '#f7c9a4'; k.fill();
    k.fillStyle = '#fff6ea'; for (const [x, y, a] of [[-20, 14, -.55], [2, 18, -.25], [24, 26, .02]]) { k.beginPath(); k.ellipse(s * x, y - 26, 8, 34, s * (a + .35), 0, 7); k.fill(); }
    k.restore();
  }
  function occhio(k, s) {
    const x = 500 + s * 70, y = 318, a = stato.occhi, g = stato.sguardo;
    if (a < .12) {   // chiuso, soddisfatto
      k.beginPath(); k.moveTo(x - 34, y - 2 - s * 3); k.quadraticCurveTo(x, y + 27, x + 34, y - 2 + s * 3);
      k.lineWidth = 8; k.lineCap = 'round'; k.strokeStyle = SCURO; k.stroke(); return;
    }
    k.save(); k.translate(x, y); k.rotate(s * -.14); k.beginPath(); k.ellipse(0, 0, 40, 37 * a, 0, 0, 7); k.fillStyle = SCURO; k.fill(); k.clip();
    tondo(k, 0, 0, 34, 31 * a, '#ffd447'); tondo(k, 0, 10, 26, 18 * a, '#ffe58a');
    tondo(k, g.x * 11, g.y * 7, 7 + stato.pupilla * 17, 27, '#170b05'); tondo(k, -10 + g.x * 8, -11 + g.y * 4, 7.5, 7.5, '#fff');
    k.restore();
  }
  function muso(k) {
    k.lineCap = 'round'; k.lineJoin = 'round'; k.strokeStyle = SCURO; k.lineWidth = 5.5;
    k.beginPath(); k.moveTo(500, 388); k.lineTo(500, 402); k.moveTo(464, 404); k.quadraticCurveTo(480, 422, 500, 402); k.quadraticCurveTo(520, 422, 536, 404); k.stroke();
    k.beginPath(); k.moveTo(480, 366); k.quadraticCurveTo(500, 358, 520, 366); k.quadraticCurveTo(516, 386, 500, 391); k.quadraticCurveTo(484, 386, 480, 366); k.fillStyle = '#c9604f'; k.fill();
    k.strokeStyle = '#fffbf4'; k.lineWidth = 3.4;
    for (const s of [-1, 1]) for (const [y, dx, dy] of [[392, 214, -34], [402, 226, 4], [412, 206, 40]]) {
      k.beginPath(); k.moveTo(500 + s * 62, y); k.quadraticCurveTo(500 + s * 140, y + dy * .3 - 10, 500 + s * dx, y + dy + stato.orecchie * -30); k.stroke();
    }
  }
  function lingua(k) {
    const l = stato.lingua; if (l < .05) return;
    k.beginPath(); k.moveTo(496, 408); k.bezierCurveTo(500, 414 + 26 * l, 522 + 18 * l, 420 + 34 * l, 540 + 12 * l, 416 + 22 * l); k.bezierCurveTo(552, 420, 540, 408, 526, 410); k.closePath();
    k.fillStyle = '#ee6a70'; k.fill(); k.lineWidth = 2.6; k.strokeStyle = 'rgba(80,20,30,.5)'; k.stroke();
  }
  const filo = (ciocche, prima) => ({ ciocche, prima, filo: LINEA, spessore: 1.5 });

  window.Gatto = {
    x0: 215, y0: 90, w: 720, h: 1140, stato, posaCoda, bordo: 880,
    strati: [
      { area: [560, 766, 310, 400], chiave: () => stato.coda, disegna: animaCoda }, filo(coda),
      { area: [306, 432, 388, 474], disegna: k => { sagoma(k); piede(k, 376, 872, 62, 22); piede(k, 624, 872, 62, 22); } },
      filo(corpo), filo(coscia(-1)), filo(coscia(1)),
      { area: [398, 592, 104, 316], disegna: k => { k.fillStyle = '#e4842f'; k.fillRect(418, 600, 64, 260); piede(k, 450, 876, 45, 22); } }, filo(zampa), filo(petto),
      { prima: giraTesta, area: [276, 92, 448, 378], chiave: () => stato.orecchie, disegna: k => { orecchio(k, -1); orecchio(k, 1); tondo(k, 500, 335, 158, 126, '#e4842f'); tondo(k, 500, 375, 148, 82, '#e4842f'); } },
      filo(testa, giraTesta),
      { prima: giraTesta, area: [262, 268, 476, 200], chiave: () => [stato.occhi, stato.pupilla, stato.orecchie, stato.sguardo.x, stato.sguardo.y].join(), disegna: k => { occhio(k, -1); occhio(k, 1); muso(k); } },
      { area: [540, 452, 144, 262], disegna: k => { k.beginPath(); k.moveTo(604, 706); k.lineTo(548, 478); k.lineTo(596, 460); k.lineTo(676, 672); k.closePath(); k.fillStyle = '#e4842f'; k.fill(); } },
      filo(braccio), filo(spalla),
      { area: [518, 408, 100, 100], disegna: k => { k.save(); k.translate(566, 456); k.rotate(-.5); tondo(k, 3, 3, 40, 32, '#d9b48f'); tondo(k, 0, 0, 38, 30, '#fff6ea'); k.strokeStyle = 'rgba(74,28,8,.45)'; k.lineWidth = 3.4; k.lineCap = 'round'; for (const y of [-10, 6]) { k.beginPath(); k.moveTo(-32, y); k.lineTo(-14, y + 1); k.stroke(); } k.restore(); } },
      { prima: giraTesta, area: [486, 396, 92, 68], chiave: () => stato.lingua, disegna: lingua }
    ],
    prova: [[574, 452, '#fff6ea'], [500, 700]]
  };
})();
