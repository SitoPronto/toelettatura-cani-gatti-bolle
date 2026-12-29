/* Le carezze al gatto: piano fa le fusa, di fretta si gonfia. Se nessuno lo tocca, si lava. */
(function () {
  'use strict';
  const tela = document.getElementById('gatto');
  if (!tela || !window.Gatto || !window.Gioco) return;
  const { collega, sorveglia, calmo } = Gioco, { limita } = Pelo;
  const pelo = new Pelo(tela, Gatto), s = Gatto.stato, dice = document.getElementById('gatto-dice');
  const FRASI = { lava: dice.textContent, guarda: 'Adesso ti guarda.', fusa: 'Così sì: fa le fusa.', gonfio: 'Troppo in fretta.' };
  let umore = 'lava', scade = 0, lecca = 3, piacere = 0, sguardo = { x: 0, y: 0 }, dentro = 0;

  function cambia(nuovo, durata) {
    scade = durata;
    if (umore === nuovo) { pelo.vai(); return; }
    umore = nuovo; dice.textContent = FRASI[nuovo];
    for (const c of pelo.ciocche) { c.T = nuovo === 'gonfio' ? 0 : 1; c.passo = nuovo === 'gonfio' ? 16 : 4; }
    if (nuovo === 'gonfio') piacere = 0;
    if (nuovo === 'lava') lecca = 3;
    if (calmo) fermo(); else pelo.vai();
  }
  const pose = {
    lava: { occhi: 0, pupilla: .35, orecchie: 0, testa: .1, lingua: 1 }, guarda: { occhi: 1, pupilla: .4, orecchie: 0, testa: .03, lingua: .62 },
    fusa: { occhi: 0, pupilla: .3, orecchie: .08, testa: -.05, lingua: 0 }, gonfio: { occhi: 1.06, pupilla: 1, orecchie: 1, testa: 0, lingua: 0 }
  };
  // con «riduci movimento» il gatto cambia posa e basta
  function fermo() {
    Object.assign(s, pose[umore]); Gatto.posaCoda();
    for (const c of pelo.ciocche) { c.t = c.T; c.s = c.v = 0; }
    pelo.disegna();
  }
  Gatto.anima = (dt, t) => {
    if (calmo) return false;
    scade -= dt; lecca -= dt;
    if (umore !== 'lava' && scade <= 0) { if (umore === 'gonfio') cambia('guarda', 2.2); else cambia('lava', 0); }
    const p = pose[umore], f = Math.min(1, dt * (umore === 'gonfio' ? 16 : 7));
    let testa = p.testa, lingua = p.lingua, giro = Math.sin(t * 1.2) * .4;
    if (umore === 'lava') { const o = Math.sin(t * 6); testa += o * .035; lingua = lecca > 0 ? .45 + o * .55 : .3; }
    if (umore === 'fusa') { testa += Math.sin(t * 2.2) * .03; giro = Math.sin(t * 2.2) * .75; }
    if (umore === 'gonfio') giro = Math.sin(t * 11) * .3;
    s.testa += (testa - s.testa) * f; s.lingua += (lingua - s.lingua) * Math.min(1, dt * 14);
    s.occhi += (p.occhi - s.occhi) * f; s.pupilla += (p.pupilla - s.pupilla) * f; s.orecchie += (p.orecchie - s.orecchie) * f;
    s.coda += (giro - s.coda) * Math.min(1, dt * 5);
    s.sguardo.x += (sguardo.x - s.sguardo.x) * Math.min(1, dt * 9); s.sguardo.y += (sguardo.y - s.sguardo.y) * Math.min(1, dt * 9);
    Gatto.posaCoda();
    return umore !== 'lava' || lecca > 0;
  };

  collega(tela, pelo, (da, a, veloce) => {
    sguardo = { x: limita((a.x - 500) / 260, -1, 1), y: limita((a.y - 340) / 300, -1, 1) };
    dentro = dentro * .7 + veloce * .3;
    pelo.passa(da, a, 90, null);
    if (umore === 'gonfio') return;
    if (dentro > 1.9) { cambia('gonfio', 1.9); return; }
    piacere += Math.hypot(a.x - da.x, a.y - da.y);
    if (umore === 'lava') { piacere = 0; cambia('guarda', 2.4); }
    else if (piacere > 420) cambia('fusa', 3); else scade = Math.max(scade, 1.8);
  });
  for (const b of document.querySelectorAll('[data-carezza]')) b.addEventListener('click', () => {
    if (b.dataset.carezza === 'fretta') { sguardo = { x: 0, y: .1 }; cambia('gonfio', 1.9); } else { piacere = 500; cambia('fusa', 4); }
  });
  sorveglia(tela, pelo, () => { if (umore === 'lava') lecca = 3; });
  // si lava a riprese: ogni tanto ricomincia, poi il disegno torna fermo
  if (!calmo) setInterval(() => { if (umore === 'lava' && pelo.visibile && !document.hidden && lecca <= 0) { lecca = 2.6; pelo.vai(); } }, 5200);
  if (calmo) fermo();
})();
