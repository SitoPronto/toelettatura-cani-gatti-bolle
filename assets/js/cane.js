/* Il cane dell'apertura: seduto di fronte, col ciuffo davanti agli occhi. Terra a 950, centro a 500. */
(function () {
  'use strict';
  const { G, limita, ovale, tondo } = Pelo, { r, fra, ciocca, zona, n1, n2 } = Pelo.fabbrica(11);
  const BIANCO = ['#fffdf8', '#faf5ee', '#f3ece4', '#ffffff'], PANNA = ['#ece3da', '#e2d8ce', '#f3ece4', '#d9cec5'];
  const GRIGIO = ['#8d8791', '#7f7984', '#9b959e', '#746e7a'], SCURO = ['#5f5966', '#544e5b', '#6b6571', '#4c4653'];

  const finoA = (y, L, terra) => Math.min(L, terra - y);

  const coda = [];
  for (let i = 0; i <= 60; i++) {
    const u = 1 - i / 60, v = 1 - u, x = v * v * 700 + 2 * v * u * 850 + u * u * 902, y = v * v * 890 + 2 * v * u * 860 + u * u * 660;
    const tg = Math.atan2(2 * v * -30 + 2 * u * -200, 2 * v * 150 + 2 * u * 52) / G;
    coda.push(ciocca(x, y, tg + (i % 2 ? 1 : -1) * fra(10, 58) * (1 - u * .55), 122, 27, u > .55 ? BIANCO : u > .35 ? PANNA : GRIGIO, .7));
  }
  const corpo = zona(222, 778, 520, 850, 31, 27, ovale(500, 730, 272, 226), (x, y) => {
    const u = (x - 500) / 272, k = Math.abs(u) + n1(x / 60, y / 60) * .12;
    return ciocca(x, y, 90 - u * 27, finoA(y, 172, 962 - Math.abs(u) * 18), 31, k > .8 ? SCURO : k > .43 ? GRIGIO : PANNA, .85, u * 16);
  });
  const zampe = [436, 564].flatMap(cx => zona(cx - 46, cx + 46, 700, 880, 23, 24, () => true, (x, y) =>
    ciocca(x, y, 90 - (x - cx) * .1, finoA(y, 104, 936), 25, Math.abs(x - cx) > 36 ? PANNA : BIANCO, .7)));
  const petto = zona(345, 655, 540, 770, 31, 25, ovale(500, 640, 160, 135), (x, y) =>
    ciocca(x, y, 90 - (x - 500) * .12, 160, 31, y > 690 ? PANNA : BIANCO, .8));
  const viso = zona(268, 732, 200, 560, 31, 25, ovale(500, 378, 228, 200), (x, y) => {
    const u = (x - 500) / 228;
    return ciocca(x, y, 90 - u * 32, 142, 31, u > .12 && y < 395 ? GRIGIO : Math.abs(u) > .7 ? PANNA : BIANCO, .75, u * 14);
  });
  // orecchie: partono dal lato della testa e scendono
  const orecchio = s => {
    const l = [];
    for (let i = 0; i < 74; i++) {
      const v = 1 - i / 73, q = fra(-1, 1), x = 500 + s * (212 + v * 52 + q * (30 + 26 * Math.sin(v * 2.6))), y = 262 + v * 205 + fra(-10, 10);
      l.push(ciocca(x, y, 90 - s * (22 - v * 20) - q * s * 9, 168, 32, i % 5 ? SCURO : GRIGIO, .6, s * 16));
    }
    return l;
  };
  const barba = zona(388, 612, 455, 590, 27, 21, ovale(500, 498, 116, 98), (x, y) => {
    const u = (x - 500) / 116;
    return ciocca(x, y, 90 - u * 46, 124, 28, y > 535 ? PANNA : BIANCO, .65, u * 26);
  });
  const baffi = [];
  for (let i = 0; i < 64; i++) {
    const s = i % 2 ? 1 : -1, u = (63 - i) / 63;
    baffi.push(ciocca(500 + s * (6 + u * 74), 474 - u * 34 + fra(-6, 6), 90 - s * (16 + u * 58), 152 - u * 26, 28, BIANCO, .6, s * 30));
  }
  // labbro: ciocche corte sotto il naso, coprono l'attacco della lingua
  const labbro = [];
  for (let i = 0; i < 34; i++) {
    const s = i % 2 ? 1 : -1, u = (33 - i) / 33;
    labbro.push(ciocca(500 + s * (4 + u * 58), 468 - u * 16, 90 - s * (12 + u * 62), 62 + u * 46, 24, BIANCO, .4, s * 26));
  }
  /* ciuffo: arruffato cade dritto davanti agli occhi, in ordine si apre a sipario sopra le sopracciglia */
  const ciuffo = [];
  for (let i = 0; i < 124; i++) {
    const u = fra(-1, 1), g = r(), s = u < 0 ? -1 : 1, q = Math.abs(u), y = 172 + q * q * 48 + g * 72, x = 500 + u * 178;
    const c = ciocca(x, y, 90 - s * (84 - q * 30 - g * 2), 194 - g * (112 - q * 60), 31, u > .07 ? (r() < .8 ? GRIGIO : SCURO) : BIANCO, .5, s * (58 + q * 12));
    c.da = (90 - u * 14 + n1(x / 70, y / 70) * 26 + fra(-7, 7)) * G - c.a; c.db = n2(x / 60, y / 60) * .8 - c.b;
    c.kl = (Math.min(265, 455 - y + fra(-20, 34)) - c.L) / c.L; c.ciuffo = 1; c.passo = 6;
    ciuffo.push(c);
  }
  ciuffo.sort((a, b) => b.y - a.y);
  for (const x of [486, 514, 500]) { const c = ciocca(x, 171, 90, 92, 30, BIANCO, .3); c.ciuffo = 1; ciuffo.push(c); }

  const stato = { occhi: 1, coda: 0, bocca: 0, sguardo: { x: 0, y: 0 } };

  function occhio(k, x, y) {
    const a = stato.occhi, g = stato.sguardo;
    tondo(k, x, y, 46, 45 * Math.max(a, .1), '#3a2f35');
    if (a < .15) return;
    k.save(); k.beginPath(); k.ellipse(x, y, 40, 40 * a, 0, 0, 7); k.clip();
    tondo(k, x, y, 42, 42, '#24120d'); tondo(k, x + g.x * 5, y + 9 + g.y * 4, 31, 28, '#7a3d17');
    tondo(k, x + g.x * 9, y + g.y * 7, 25, 26, '#120806');
    tondo(k, x - 12 + g.x * 5, y - 15 + g.y * 4, 12, 13, '#fff'); tondo(k, x + 14 + g.x * 5, y + 14 + g.y * 4, 5.5, 5.5, '#ffffffcc');
    k.restore();
  }
  function zampa(k, x, y, l, base, sopra) {
    tondo(k, x, y + 5, l, 32, base); tondo(k, x, y, l - 4, 28, sopra);
    k.strokeStyle = 'rgba(50,38,44,.4)'; k.lineWidth = 4; k.lineCap = 'round';
    for (const s of [-1, 1]) { k.beginPath(); k.moveTo(x + s * l * .3, y + 8); k.lineTo(x + s * l * .33, y + 24); k.stroke(); }
  }
  function bocca(k) {
    const h = stato.bocca; if (h < .02) return;
    k.beginPath(); k.moveTo(464, 505); k.bezierCurveTo(452, 516 + 122 * h, 548, 516 + 122 * h, 536, 505); k.closePath(); k.fillStyle = '#ee6a70'; k.fill();
    k.lineWidth = 2.4; k.strokeStyle = 'rgba(80,20,30,.45)'; k.stroke();
    k.beginPath(); k.moveTo(500, 520); k.lineTo(500, 516 + 62 * h); k.lineWidth = 4.5; k.lineCap = 'round'; k.strokeStyle = '#c9444f'; k.stroke();
  }
  function naso(k) {
    k.beginPath(); k.moveTo(440, 420); k.bezierCurveTo(438, 384, 562, 384, 560, 420); k.bezierCurveTo(560, 452, 526, 476, 500, 476); k.bezierCurveTo(474, 476, 440, 452, 440, 420);
    k.fillStyle = '#1d1413'; k.fill(); tondo(k, 476, 407, 21, 9, '#75645f', -.2); tondo(k, 475, 440, 9, 7, '#000'); tondo(k, 525, 440, 9, 7, '#000');
  }

  window.Cane = {
    x0: 98, y0: 140, w: 890, h: 850, stato, ciuffo,
    strati: [
      { area: [120, 905, 770, 85], disegna: k => tondo(k, 505, 948, 372, 32, '#dd6420') },
      { ciocche: coda, prima: k => { k.translate(705, 890); k.rotate(stato.coda); k.translate(-705, -890); } },
      { area: [212, 522, 576, 448], disegna: k => { zampa(k, 300, 926, 80, '#b9aea6', '#e2d8ce'); zampa(k, 700, 926, 80, '#b9aea6', '#e2d8ce'); tondo(k, 500, 730, 244, 200, '#746e7a'); } },
      { ciocche: corpo },
      { area: [362, 692, 276, 284], disegna: k => { k.fillStyle = '#d9cec5'; for (const x of [436, 564]) { k.fillRect(x - 46, 700, 92, 220); zampa(k, x, 930, 66, '#c9beb5', '#fffdf8'); } } },
      { ciocche: zampe }, { ciocche: petto },
      { area: [278, 178, 444, 400], disegna: k => tondo(k, 500, 378, 214, 192, '#e2d8ce') },
      { ciocche: viso }, { ciocche: orecchio(-1) }, { ciocche: orecchio(1) }, { ciocche: barba },
      { ciocche: baffi }, { area: [436, 492, 128, 130], chiave: () => stato.bocca, disegna: bocca }, { ciocche: labbro },
      { area: [352, 292, 296, 108], chiave: () => stato.occhi + ',' + stato.sguardo.x + ',' + stato.sguardo.y, disegna: k => { occhio(k, 406, 346); occhio(k, 594, 346); } },
      { ciocche: ciuffo }, { area: [432, 382, 136, 102], disegna: naso }
    ],
    prova: [[500, 462, '#1d1413'], [500, 700]]
  };
})();
