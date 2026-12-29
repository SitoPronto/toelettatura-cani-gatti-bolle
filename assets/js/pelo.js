/* Motore del pelo: ciocche disegnate su canvas. Ogni ciocca ha due pose, arruffata (t=0) e in ordine (t=1),
   e una molla che la piega quando ci passa il dito. Lo usano cane.js e gatto.js; pelo-gl.js lo rende veloce. */
(function () {
  'use strict';
  const G = Math.PI / 180;
  const limita = (v, a, b) => v < a ? a : v > b ? b : v;

  // numeri a caso sempre uguali: l'animale è identico a ogni apertura della pagina
  function dado(seme) {
    return () => {
      seme = seme + 0x6D2B79F5 | 0;
      let t = Math.imul(seme ^ seme >>> 15, 1 | seme);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // rumore morbido fra -1 e 1: le ciocche vicine si arruffano insieme, a ciuffi e non a caso
  function rumore(seme) {
    const r = dado(seme), g = Array.from({ length: 1024 }, () => r() * 2 - 1);
    const v = (i, j) => g[(i * 57 + j * 131) & 1023], f = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const i = Math.floor(x), j = Math.floor(y), u = f(x - i), w = f(y - j);
      return (v(i, j) * (1 - u) + v(i + 1, j) * u) * (1 - w) + (v(i, j + 1) * (1 - u) + v(i + 1, j + 1) * u) * w;
    };
  }

  // gli attrezzi per costruire un animale, con un seme per i numeri a caso
  function fabbrica(seme) {
    const r = dado(seme), fra = (a, b) => a + (b - a) * r(), uno = l => l[Math.floor(r() * l.length)];
    const n1 = rumore(5), n2 = rumore(9);
    // gradi: 90 = verso il basso, 180 = sinistra, 0 = destra. m = quanto si arruffa
    function ciocca(x, y, gradi, L, w, colori, m = 1, curva = 0) {
      const a = n1(x / 105, y / 105), b = n2(x / 90, y / 90);
      return {
        x, y, L: L * fra(.86, 1.14), w: w * fra(.8, 1.2), c: uno(colori),
        a: (gradi + fra(-5, 5)) * G, b: (curva + fra(-9, 9)) * G,
        da: (a * 2 + fra(-.3, .3)) * m, db: (b * 2.2 + fra(-.4, .4)) * m, o: (b * .8 + fra(-.25, .25)) * m, kl: fra(-.12, .22) * m
      };
    }
    // riempie una zona a file, dal basso verso l'alto: chi sta sopra copre chi sta sotto
    function zona(x0, x1, y0, y1, px, py, dentro, crea) {
      const l = [];
      for (let y = y1, i = 0; y >= y0; y -= py, i++)
        for (let x = x0 + (i % 2) * px / 2; x <= x1; x += px) {
          const u = x + fra(-.35, .35) * px, v = y + fra(-.35, .35) * py;
          if (dentro(u, v)) l.push(crea(u, v));
        }
      return l;
    }
    return { r, fra, uno, ciocca, zona, n1, n2 };
  }

  // una ciocca: radice (x,y), direzione a, curva b, onda o, lunghezza L, larghezza w
  function traccia(k, x, y, a, b, o, L, w) {
    const s = L / 3, a1 = a + o, a2 = a + b * .5 - o * .6, a3 = a + b;
    const c1 = Math.cos(a1), s1 = Math.sin(a1), c2 = Math.cos(a2), s2 = Math.sin(a2);
    const x1 = x + c1 * s, y1 = y + s1 * s, x2 = x1 + c2 * s, y2 = y1 + s2 * s;
    const x3 = x2 + Math.cos(a3) * s, y3 = y2 + Math.sin(a3) * s, r = w * .36, m = w * .62, p = w * .46;
    k.moveTo(x - s1 * r, y + c1 * r);
    k.bezierCurveTo(x1 - s1 * m, y1 + c1 * m, x2 - s2 * p, y2 + c2 * p, x3, y3);
    k.bezierCurveTo(x2 + s2 * p, y2 - c2 * p, x1 + s1 * m, y1 - c1 * m, x + s1 * r, y - c1 * r);
    k.quadraticCurveTo(x - c1 * r, y - s1 * r, x - s1 * r, y + c1 * r);
  }

  class Pelo {
    /* disegno = { x0, y0, w, h, strati, prova }. Uno strato è fatto di ciocche ({ ciocche, filo, spessore }) oppure di
       forme piene ({ area, disegna(k), chiave() se cambia nel tempo }); prima(k) lo sposta o lo gira */
    constructor(tela, disegno) {
      this.tela = tela; this.d = disegno;
      this.ciocche = disegno.strati.flatMap(s => s.ciocche || []);
      for (const c of this.ciocche) { c.t = c.T = c.t || 0; c.s = c.v = 0; }
      this.fermo = true; this.visibile = true; this.ora = 0; this.dopo = null;
      this.giro = this.giro.bind(this);
    }
    misura() {
      const r = this.tela.getBoundingClientRect();
      if (!r.width) return;
      const nuovo = this.gl === undefined;
      if (nuovo) this.gl = Pelo.veloce ? Pelo.veloce(this) : null;
      const t = this.gl ? this.gl.tela : this.tela, f = Math.min(window.devicePixelRatio || 1, this.gl ? 2.5 : 1.5);
      const w = Math.round(r.width * f), h = Math.round(r.width * this.d.h / this.d.w * f);
      if (!nuovo && w === t.width && h === t.height) return;
      t.width = w; t.height = h; this.scala = w / this.d.w; this.disegna();
      if (nuovo && this.gl) { if (this.gl.riuscito()) { this.tela.after(t); this.tela.style.opacity = 0; } else this.normale(); }
    }
    // la scheda grafica non va: si torna al disegno normale, che funziona ovunque.
    // Se era solo persa (succede quando il telefono mette via la pagina) dopo un poco si riprova
    normale(persa) {
      if (!this.gl) return;
      this.gl.tela.remove(); this.gl = null; this.tela.style.opacity = ''; this.tela.width = 0; this.misura(); this.vai();
      this.riprove = (this.riprove || 0) + 1;
      if (persa && this.riprove < 5) setTimeout(() => { this.gl = undefined; this.misura(); }, 700);
    }
    // da coordinate dello schermo a coordinate del disegno
    punto(e) {
      const r = this.tela.getBoundingClientRect(), f = this.d.w / r.width;
      return { x: (e.clientX - r.left) * f + this.d.x0, y: (e.clientY - r.top) * f + this.d.y0 };
    }
    disegna() { if (this.scala) { if (this.gl) this.gl.disegna(); else this.dipingi(); } }
    dipingi() {
      const k = this.k || (this.k = this.tela.getContext('2d'));
      k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, this.tela.width, this.tela.height);
      k.setTransform(this.scala, 0, 0, this.scala, -this.d.x0 * this.scala, -this.d.y0 * this.scala);
      k.lineJoin = 'round';
      for (const s of this.d.strati) {
        k.save();
        if (s.prima) s.prima(k);
        if (s.disegna) { s.disegna(k); k.restore(); continue; }
        k.lineWidth = s.spessore || 1.6; k.strokeStyle = s.filo || 'rgba(50,38,44,.26)';
        for (const c of s.ciocche) {
          const g = 1 - c.t;
          k.beginPath();
          traccia(k, c.x, c.y, c.a + c.da * g + c.s * .55, c.b + c.db * g + c.s, c.o * g, c.L * (1 + c.kl * g), c.w);
          k.fillStyle = c.c; k.fill(); k.stroke();
        }
        k.restore();
      }
    }
    // una copia ferma dell'animale, in ordine, su un'altra tela; l'originale resta com'è
    static ritratto(tela, disegno, posa) {
      const p = Object.create(Pelo.prototype), r = tela.getBoundingClientRect(), stato = { ...disegno.stato };
      if (!r.width) return;
      const f = Math.min(window.devicePixelRatio || 1, 2);
      tela.width = Math.round(r.width * f); tela.height = Math.round(r.width * disegno.h / disegno.w * f);
      Object.assign(p, { tela, k: tela.getContext('2d'), d: disegno, scala: tela.width / disegno.w });
      const tutte = disegno.strati.flatMap(s => s.ciocche || []), prima = tutte.map(c => [c.t, c.s]);
      for (const c of tutte) { c.t = 1; c.s = 0; }
      Object.assign(disegno.stato, posa); if (disegno.posaCoda) disegno.posaCoda();
      p.dipingi();
      tutte.forEach((c, i) => { [c.t, c.s] = prima[i]; });
      Object.assign(disegno.stato, stato); if (disegno.posaCoda) disegno.posaCoda();
    }
    // avvia l'animazione; si spegne da sola quando non si muove più niente
    vai() { if (this.fermo) { this.fermo = false; this.ora = 0; requestAnimationFrame(this.giro); } }
    giro(adesso) {
      const dt = this.ora ? Math.min((adesso - this.ora) / 1000, .05) : .016;
      this.ora = adesso;
      let vivo = this.d.anima ? this.d.anima(dt, adesso / 1000, this) : false;
      for (const c of this.ciocche) {
        const d = c.T - c.t;
        if (d > .003 || d < -.003) { c.t += d * Math.min(1, dt * (c.passo || 8)); vivo = true; } else c.t = c.T;
        if (c.s || c.v) {
          c.v += (-c.s * 110 - c.v * 9) * dt; c.s = limita(c.s + c.v * dt, -1.3, 1.3);
          if (Math.abs(c.s) < .004 && Math.abs(c.v) < .04) c.s = c.v = 0; else vivo = true;
        }
      }
      if (this.visibile) this.disegna();
      if (vivo && this.visibile) requestAnimationFrame(this.giro); else this.fermo = true;
    }
    /* il dito passa da p a q: le ciocche vicine si piegano nel verso del movimento;
       effetto(ciocca, forza) decide che cosa succede in più (pettinare, gonfiare...) */
    passa(p, q, raggio, effetto) {
      const dx = q.x - p.x, dy = q.y - p.y, lung = Math.hypot(dx, dy);
      if (!lung) return;
      const verso = Math.atan2(dy, dx), spinta = Math.min(lung, 90) / 90;
      for (const c of this.ciocche) {
        const mx = c.x + Math.cos(c.a) * c.L * .45, my = c.y + Math.sin(c.a) * c.L * .45;
        const u = limita(((mx - p.x) * dx + (my - p.y) * dy) / (lung * lung), 0, 1);
        const f = 1 - Math.hypot(mx - p.x - dx * u, my - p.y - dy * u) / raggio;
        if (f <= 0) continue;
        c.v += Math.sin(verso - c.a - c.b * .5) * spinta * f * 9;
        if (effetto) effetto(c, f * Math.min(1, lung / 60));
      }
      this.vai();
    }
  }
  window.Pelo = Pelo; Pelo.G = G; Pelo.dado = dado; Pelo.rumore = rumore; Pelo.fabbrica = fabbrica;
  Pelo.ovale = (cx, cy, rx, ry) => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
  Pelo.tondo = (k, x, y, rx, ry, c, g = 0) => { k.beginPath(); k.ellipse(x, y, rx, ry, g, 0, 7); k.fillStyle = c; k.fill(); };
  Pelo.limita = limita;
})();
