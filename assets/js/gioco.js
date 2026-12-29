/* Il gioco col dito: il ciuffo del cane (qui) e le carezze al gatto (gatto-gioco.js).
   Il gesto è orizzontale: touch-action lascia sempre alla pagina lo scorrimento verticale. */
(function () {
  'use strict';
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { limita } = Pelo;

  /* collega un disegno al dito e al mouse. mossa(da, a, velocità) riceve punti nelle coordinate del disegno */
  function collega(tela, pelo, mossa) {
    let ultimo = null;
    const giu = e => { ultimo = { ...pelo.punto(e), t: e.timeStamp }; mossa({ x: ultimo.x - 1, y: ultimo.y }, ultimo, 0); };
    const muovi = e => {
      const p = { ...pelo.punto(e), t: e.timeStamp };
      if (ultimo && p.t - ultimo.t < 180) mossa(ultimo, p, Math.hypot(p.x - ultimo.x, p.y - ultimo.y) / Math.max(1, p.t - ultimo.t));
      ultimo = p;
    };
    tela.addEventListener('pointerdown', giu); tela.addEventListener('pointermove', muovi);
    for (const t of ['pointerup', 'pointercancel', 'pointerleave']) tela.addEventListener(t, () => { ultimo = null; });
  }
  // avvisa una volta sola, quando un elemento sta per arrivare sullo schermo
  function vicino(el, fai) {
    const o = new IntersectionObserver(v => { if (v.some(x => x.isIntersecting)) { o.disconnect(); fai(); } }, { rootMargin: '700px 0px' });
    o.observe(el);
  }
  // prepara il disegno quando serve e lo anima solo mentre si vede
  function sorveglia(tela, pelo, quando) {
    let pronto = false;
    const prepara = () => { pronto = true; pelo.misura(); };
    vicino(tela, prepara);
    addEventListener('resize', () => { if (pronto) pelo.misura(); });
    new IntersectionObserver(v => {
      pelo.visibile = v[v.length - 1].isIntersecting;
      if (pelo.visibile) { prepara(); pelo.vai(); if (quando) quando(); }
    }, { threshold: .15 }).observe(tela);
  }
  window.Gioco = { collega, sorveglia, vicino, calmo };

  /* ---------- cane ---------- */
  const tela = document.getElementById('cane');
  if (!tela || !window.Cane) return;
  const pelo = new Pelo(tela, Cane), s = Cane.stato, tasto = document.getElementById('ciuffo'), blocco = document.getElementById('mossa'), dice = document.getElementById('eccolo');
  const prima = dice.innerHTML, descrizione = tela.getAttribute('aria-label');
  let trovato = false, giocato = false, festa = 0, vita = 0, palpebra = 3, sguardo = { x: 0, y: 0 };

  Cane.anima = (dt, t) => {
    palpebra -= dt; if (palpebra < -.16) palpebra = 2.2 + (t * 7 % 3);
    const a = palpebra < 0 ? Math.abs(palpebra + .08) / .08 : 1;
    s.occhi += (limita(a, 0, 1) - s.occhi) * Math.min(1, dt * 30); vita -= dt;
    s.bocca += ((trovato ? 1 : 0) - s.bocca) * Math.min(1, dt * 6);
    festa = Math.max(0, festa - dt); s.coda = trovato ? Math.sin(t * 13) * .17 * Math.min(1, .25 + festa) : s.coda * .9;
    s.sguardo.x += (sguardo.x - s.sguardo.x) * Math.min(1, dt * 7); s.sguardo.y += (sguardo.y - s.sguardo.y) * Math.min(1, dt * 7);
    return !calmo && vita > 0;
  };
  const aperto = () => Cane.ciuffo.reduce((n, c) => n + c.T, 0) / Cane.ciuffo.length;

  function trova() {
    if (trovato) return;
    trovato = true; festa = 2.4; vita = 7;
    for (const c of Cane.ciuffo) c.T = 1;
    tela.setAttribute('aria-label', 'Disegno di un cane seduto di fronte, col ciuffo aperto: si vedono gli occhi.');
    dice.textContent = 'Eccolo. Adesso tocca al tuo.'; blocco.classList.add('fatto');
    tasto.lastElementChild.textContent = 'Spettinalo';
    pelo.vai();
  }
  function spettina() {
    trovato = false; vita = 2;
    for (const c of pelo.ciocche) { c.T = 0; c.v += (Math.random() - .5) * 16; }
    tela.setAttribute('aria-label', descrizione);
    dice.innerHTML = prima; blocco.classList.remove('fatto'); tasto.lastElementChild.textContent = 'Spostagli il ciuffo';
    pelo.vai();
  }
  const pettina = (c, f) => { c.T = Math.min(1, c.T + f * (c.ciuffo ? .34 : .5)); };
  function mossa(da, a) {
    giocato = true; vita = Math.max(vita, 2.5);
    sguardo = { x: limita((a.x - 500) / 330, -1, 1), y: limita((a.y - 400) / 330, -1, 1) };
    pelo.passa(da, a, 150, pettina);
    if (!trovato && aperto() > .55) trova();
    if (calmo) subito();
  }
  // chi ha chiesto meno movimento vede direttamente il risultato
  function subito() { for (const c of pelo.ciocche) { c.t = c.T; c.s = c.v = 0; } s.bocca = trovato ? 1 : 0; pelo.disegna(); }

  // una passata di spazzola automatica, da una parte all'altra
  function passata(da, a, tempo, effetto, fine) {
    let u = 0, p = { ...da }, prec = performance.now();
    const passo = ora => {
      u = Math.min(1, u + (ora - prec) / tempo); prec = ora;
      const e = u * u * (3 - 2 * u), q = { x: da.x + (a.x - da.x) * e, y: da.y + (a.y - da.y) * e };
      pelo.passa(p, q, 170, effetto); p = q;
      if (u < 1) requestAnimationFrame(passo); else if (fine) fine();
    };
    requestAnimationFrame(passo);
  }
  tasto.addEventListener('click', () => {
    if (trovato) { spettina(); if (calmo) subito(); return; }
    giocato = true;
    if (calmo) { for (const c of pelo.ciocche) c.T = 1; trova(); subito(); return; }
    passata({ x: 470, y: 300 }, { x: 180, y: 380 }, 420, pettina, () => passata({ x: 530, y: 300 }, { x: 830, y: 380 }, 420, pettina, () => {
      trova(); passata({ x: 300, y: 560 }, { x: 760, y: 600 }, 480, pettina, () => passata({ x: 740, y: 780 }, { x: 260, y: 800 }, 480, pettina));
    }));
  });

  collega(tela, pelo, mossa);
  pelo.misura(); sorveglia(tela, pelo);
  if (!calmo) setTimeout(() => {   // sbirciata: il ciuffo si alza un attimo e ricade
    if (giocato || !pelo.visibile) return;
    const parte = Cane.ciuffo.filter(c => c.x < 505);
    passata({ x: 520, y: 270 }, { x: 250, y: 330 }, 520, null); for (const c of parte) c.T = .92; pelo.vai();
    setTimeout(() => { if (!giocato) for (const c of parte) c.T = 0; pelo.vai(); }, 1500);
  }, 1100);
  // ogni tanto sbatte le palpebre, poi il disegno torna fermo
  if (!calmo) setInterval(() => { if (trovato && pelo.visibile && !document.hidden && vita <= 0) { vita = .5; palpebra = .05; pelo.vai(); } }, 4200);
})();
