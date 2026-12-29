/* Orari, «aperto ora», frase per WhatsApp, menu che segue la pagina. */
(function () {
  'use strict';
  const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];

  /* ---------- orari: domenica = 0. Per cambiarli basta questa riga (e i dati per Google in index.html) ---------- */
  const M = ['9:00', '12:30'], P = ['16:30', '20:00'];
  const ORARI = [[], [M, P], [M, P], [M, P], [M], [M, P], [M, P]];
  const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  const FESTE = ['1-1', '6-1', '25-4', '1-5', '2-6', '15-8', '4-10', '1-11', '8-12', '25-12', '26-12'];
  const minuti = o => { const [h, m] = o.split(':'); return h * 60 + +m; };
  const trattino = f => f[0] + '–' + f[1];

  // data e ora in Italia, qualunque sia il fuso del telefono
  function adesso() {
    const p = {}, f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' });
    for (const x of f.formatToParts(new Date())) p[x.type] = +x.value;
    return { anno: p.year, mese: p.month, giorno: p.day, sett: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), min: p.hour * 60 + p.minute };
  }
  // lunedì dell'Angelo (algoritmo gregoriano)
  function pasquetta(a) {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25), h = Math.floor((c - g + 1) / 3);
    const i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * i + 22 * m) / 451);
    const t = i + m - 7 * n + 114, u = new Date(Date.UTC(a, Math.floor(t / 31) - 1, t % 31 + 2));
    return u.getUTCDate() + '-' + (u.getUTCMonth() + 1);
  }
  const festa = d => { const x = d.getUTCDate() + '-' + (d.getUTCMonth() + 1); return FESTE.includes(x) || x === pasquetta(d.getUTCFullYear()); };

  function stato() {
    const o = adesso(), oggi = new Date(Date.UTC(o.anno, o.mese - 1, o.giorno)), fasce = ORARI[o.sett];
    if (festa(oggi)) return { ...o, classe: '', breve: 'Oggi è festa', lungo: 'Oggi è festa: chiama prima di partire', oggi: '' };
    const dentro = fasce.findIndex(f => o.min >= minuti(f[0]) && o.min < minuti(f[1])), poi = fasce.find(f => o.min < minuti(f[0]));
    const riga = !fasce.length ? 'La ' + GIORNI[o.sett] + ' è chiuso.' : fasce.length === 1 ? 'Oggi solo la mattina, ' + trattino(fasce[0]) + '.' : 'Oggi ' + fasce.map(trattino).join(' e ') + '.';
    if (dentro >= 0) return { ...o, dentro, classe: 'aperto', breve: 'Aperto ora', lungo: 'Aperto ora, chiude alle ' + fasce[dentro][1], oggi: riga };
    if (poi) return { ...o, classe: '', breve: 'Chiuso ora', lungo: 'Chiuso ora, ' + (poi === fasce[0] ? 'apre' : 'riapre') + ' alle ' + poi[0], oggi: riga };
    for (let i = 1; i < 9; i++) {
      const g = new Date(oggi.getTime() + i * 864e5), f = ORARI[g.getUTCDay()];
      if (f.length && !festa(g)) return { ...o, classe: '', breve: 'Chiuso ora', lungo: 'Chiuso ora, riapre ' + (i === 1 ? 'domani' : GIORNI[g.getUTCDay()]) + ' alle ' + f[0][0], oggi: riga };
    }
    return { ...o, classe: '', breve: 'Orari', lungo: 'Chiama per gli orari', oggi: riga };
  }

  function mostraOrari() {
    const s = stato(), chip = $('[data-adesso]');
    chip.classList.toggle('aperto', s.classe === 'aperto'); $('[data-breve]').textContent = s.breve;
    for (const e of $$('[data-lungo]')) { e.textContent = s.lungo; e.className = 'luce ' + s.classe; }
    $('[data-oggi]').textContent = s.oggi; $('[data-feste]').hidden = !s.oggi;
    const col = (s.sett + 6) % 7;                          // la tabella comincia dal lunedì
    $$('#settimana tr').forEach((r, i) => $$(i ? 'td' : 'th', r).forEach((c, j) => {
      c.classList.toggle('oggi', j === col);
      if (!i) return;
      const ora = j === col && s.dentro === i - 1;
      c.classList.toggle('ora', ora);
      if (c.classList.contains('si')) c.firstElementChild.textContent = ora ? 'aperto ora' : 'aperto';
    }));
  }
  mostraOrari();
  setInterval(mostraOrari, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) mostraOrari(); });

  /* ---------- la frase per WhatsApp ---------- */
  const frase = $('#frase'), chi = frase.elements.chi, come = frase.elements.come, nota = frase.elements.nota;
  const COME = { cane: ['di taglia piccola', 'di taglia media', 'di taglia grande'], gatto: ['a pelo corto', 'a pelo lungo'] };
  const metro = document.createElement('span');
  metro.className = 'metro'; metro.setAttribute('aria-hidden', 'true'); frase.append(metro);
  // la casella è larga quanto la parola scelta (dove il browser non lo fa da solo)
  function larghezza(s) {
    if (window.CSS && CSS.supports('field-sizing', 'content')) return;
    const c = getComputedStyle(s);
    metro.style.font = c.font; metro.textContent = s.selectedOptions[0].text;
    s.style.width = Math.ceil(metro.getBoundingClientRect().width + parseFloat(c.paddingLeft) + parseFloat(c.paddingRight) + 2) + 'px';
  }
  function scriviFrase() {
    const testo = 'Buongiorno, vorrei prenotare la toelettatura per il mio ' + chi.value + ' ' + come.value + '.' + (nota.value ? ' ' + nota.value + '.' : '') + ' Quando posso portarlo?';
    $('#manda').href = 'https://wa.me/393505396911?text=' + encodeURIComponent(testo);
    for (const s of [chi, come, nota]) larghezza(s);
  }
  function animale(quale) {
    chi.value = quale;
    come.replaceChildren(...COME[quale].map(t => new Option(t)));
    come.selectedIndex = quale === 'cane' ? 1 : 0;
    scriviFrase(); ritratto();
  }
  // l'animale scelto, seduto sulla riga sopra il numero
  const tela = $('#ritratto');
  let vista = false;
  function ritratto() {
    const c = chi.value === 'cane', d = c ? window.Cane : window.Gatto;
    tela.className = 'ritratto ritratto--' + chi.value;
    if (!vista || !d) return;
    Pelo.ritratto(tela, d, c ? { occhi: 1, bocca: 1, coda: 0, sguardo: { x: -.5, y: -.2 } } : { occhi: 1, pupilla: .5, orecchie: 0, testa: .02, lingua: 0, coda: 0, sguardo: { x: -.6, y: -.2 } });
  }
  chi.addEventListener('change', () => animale(chi.value));
  come.addEventListener('change', scriviFrase);
  nota.addEventListener('change', scriviFrase);
  frase.addEventListener('submit', e => e.preventDefault());
  for (const a of $$('[data-porta]')) a.addEventListener('click', () => animale(a.dataset.porta));
  animale('cane');
  if (window.Gioco) Gioco.vicino(tela, () => { vista = true; ritratto(); });
  if (document.fonts) document.fonts.ready.then(scriviFrase);
  addEventListener('resize', () => { scriviFrase(); ritratto(); });

  /* ---------- testata: segue la parte in cui sei ---------- */
  const testa = $('.testa'), voci = $$('.nome a'), campi = $$('[data-campo]');
  let prima = '', attesa = false;
  function segui() {
    const y = testa.offsetHeight * .6;
    let campo = 'arancio', parte = 'cani';
    for (const c of campi) if (c.getBoundingClientRect().top <= y) { campo = c.dataset.campo; parte = c.dataset.parte || ''; }
    if (campo + parte === prima) return;
    prima = campo + parte;
    testa.dataset.colore = campo;
    for (const v of voci) {
      const qui = v.hash === '#' + parte;
      v.classList.toggle('qui', qui);
      if (qui) v.setAttribute('aria-current', 'true'); else v.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll', () => {
    if (attesa) return;
    attesa = true;
    requestAnimationFrame(() => { attesa = false; segui(); });
  }, { passive: true });
  segui();
})();
