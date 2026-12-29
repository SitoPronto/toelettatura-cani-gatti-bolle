/* Il motore del pelo in versione veloce: le ciocche le disegna la scheda grafica (WebGL 2).
   La forma è la stessa di traccia() in pelo.js. Se la scheda grafica non risponde come deve,
   il sito torna da solo al disegno normale. */
(function () {
  'use strict';
  if (!window.Pelo) return;

  const CIOCCA = `#version 300 es
precision highp float;
layout(location=0) in vec2 v;   // posto lungo la ciocca (0 radice, 1 punta, -1 dietro la radice) e lato
layout(location=1) in vec4 p;   // x, y, direzione, curva
layout(location=2) in vec3 q;   // onda, lunghezza, larghezza
layout(location=3) in vec3 c;
uniform vec4 T, V; uniform vec2 O; uniform float E;
out vec3 col, d;
void main() {
  float s = q.y / 3., w = q.z, u = max(v.x, 0.), k = 1. - u;
  float a1 = p.z + q.x, a2 = p.z + p.w * .5 - q.x * .6, a3 = p.z + p.w;
  vec2 g1 = vec2(cos(a1), sin(a1)), g2 = vec2(cos(a2), sin(a2)), g3 = vec2(cos(a3), sin(a3));
  vec2 A = p.xy + g1 * s, B = A + g2 * s, C = B + g3 * s;
  vec2 m = k * k * k * p.xy + 3. * k * k * u * A + 3. * k * u * u * B + u * u * u * C;
  vec2 o = w * ((k * k * k * .36 + 3. * k * k * u * .62) * vec2(-g1.y, g1.x) + 3. * k * u * u * .46 * vec2(-g2.y, g2.x));
  float h = length(o), dietro = v.x < 0. ? w * .18 + E : 0.;
  vec2 n = h > .001 ? o / h : vec2(-g3.y, g3.x);
  vec2 P = m + n * v.y * (h + E) - g1 * dietro + g3 * (u == 1. ? E : 0.);
  P = vec2(T.x * P.x + T.z * P.y, T.y * P.x + T.w * P.y) + O;
  gl_Position = vec4(P * V.xy + V.zw, 0., 1.);
  col = c; d = vec3(v.y * (h + E), dietro, h);
}`;
  const PELO = `#version 300 es
precision highp float;
in vec3 col, d; uniform vec4 F; uniform float X, S; out vec4 f;
void main() {
  float l = d.z - length(vec2(d.x, d.y * 2.));
  float a = clamp(l * X + .5, 0., 1.), b = F.a * clamp((S - abs(l)) * X + .5, 0., 1.);
  f = vec4(col * a * (1. - b) + F.rgb * b, a * (1. - b) + b);
}`;
  const FOGLIO = `#version 300 es
precision highp float;
uniform vec4 R, T, V; uniform vec2 O; out vec2 t;
void main() {
  t = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 P = R.xy + t * R.zw;
  P = vec2(T.x * P.x + T.z * P.y, T.y * P.x + T.w * P.y) + O;
  gl_Position = vec4(P * V.xy + V.zw, 0., 1.);
}`;
  const COLORE = `#version 300 es
precision highp float;
in vec2 t; uniform sampler2D I; out vec4 f;
void main() { f = texture(I, t); }`;

  const POSTI = [-1, 0, .08, .18, .3, .43, .57, .7, .82, .92, 1], VERTICI = POSTI.length * 2;
  const quaderno = document.createElement('canvas').getContext('2d');   // qui si leggono i colori e le trasformazioni
  function numeri(colore) {
    quaderno.clearRect(0, 0, 1, 1); quaderno.fillStyle = '#000'; quaderno.fillStyle = colore;
    const s = quaderno.fillStyle;
    if (s[0] === '#') return [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255).concat(1);
    const n = s.match(/[\d.]+/g).map(Number); return [n[0] / 255, n[1] / 255, n[2] / 255, n[3]];
  }

  class Veloce {
    constructor(pelo) {
      this.pelo = pelo; this.tela = document.createElement('canvas');
      this.tela.className = pelo.tela.className + ' sopra'; this.tela.setAttribute('aria-hidden', 'true');
      const gl = this.gl = this.tela.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true });
      if (!gl) throw new Error('niente WebGL 2');
      this.tela.addEventListener('webglcontextlost', () => { if (pelo.gl === this) pelo.normale(true); });
      this.pc = this.programma(CIOCCA, PELO, ['T', 'V', 'O', 'E', 'F', 'X', 'S']);
      this.pf = this.programma(FOGLIO, COLORE, ['R', 'T', 'V', 'O']);
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const forma = new Float32Array(POSTI.flatMap(u => [u, -1, u, 1])), colori = new Float32Array(pelo.ciocche.flatMap(c => numeri(c.c).slice(0, 3)));
      this.dati = new Float32Array(pelo.ciocche.length * 7);
      const fisso = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
      const bf = fisso(forma), bc = fisso(colori); this.bd = fisso(this.dati);
      this.vuoto = gl.createVertexArray();
      let inizio = 0;
      this.strati = pelo.d.strati.map(s => {
        if (!s.ciocche) return { s, foglio: gl.createTexture(), chiave: null };
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        const legato = (n, b, quanti, passo, da, perCiocca) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(n); gl.vertexAttribPointer(n, quanti, gl.FLOAT, false, passo, da);
          if (perCiocca) gl.vertexAttribDivisor(n, 1);
        };
        legato(0, bf, 2, 0, 0); legato(1, this.bd, 4, 28, inizio * 28, true); legato(2, this.bd, 3, 28, inizio * 28 + 16, true); legato(3, bc, 3, 0, inizio * 12, true);
        inizio += s.ciocche.length;
        return { s, vao, quante: s.ciocche.length, filo: numeri(s.filo || 'rgba(50,38,44,.26)') };
      });
      gl.bindVertexArray(null);
    }
    programma(v, f, nomi) {
      const gl = this.gl, p = gl.createProgram();
      for (const [tipo, testo] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(tipo); gl.shaderSource(o, testo); gl.compileShader(o); gl.attachShader(p, o); }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('programma grafico: ' + gl.getProgramInfoLog(p));
      const u = { p }; for (const n of nomi) u[n] = gl.getUniformLocation(p, n);
      return u;
    }
    // le parti senza pelo (occhi, naso, zampe) si disegnano una volta e si rifanno solo quando cambiano
    aggiorna(v, X, d) {
      const { gl } = this, s = v.s, chiave = X + '/' + (s.chiave ? s.chiave() : '');
      gl.bindTexture(gl.TEXTURE_2D, v.foglio);
      if (chiave === v.chiave) return;
      v.chiave = chiave;
      const x = d.x0 + Math.floor((s.area[0] - d.x0) * X) / X, y = d.y0 + Math.floor((s.area[1] - d.y0) * X) / X;
      const w = Math.ceil(s.area[2] * X) + 1, h = Math.ceil(s.area[3] * X) + 1, k = this.k || (this.k = document.createElement('canvas').getContext('2d'));
      k.canvas.width = w; k.canvas.height = h; k.setTransform(X, 0, 0, X, -x * X, -y * X); s.disegna(k);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k.canvas);
      for (const [n, c] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, n, c);
      v.R = [x, y, w / X, h / X];
    }
    disegna() {
      const { gl, pelo, dati } = this, d = pelo.d, X = pelo.scala, w = this.tela.width / X, h = this.tela.height / X;
      let i = 0;
      for (const c of pelo.ciocche) {
        const g = 1 - c.t;
        dati[i++] = c.x; dati[i++] = c.y; dati[i++] = c.a + c.da * g + c.s * .55; dati[i++] = c.b + c.db * g + c.s;
        dati[i++] = c.o * g; dati[i++] = c.L * (1 + c.kl * g); dati[i++] = c.w;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bd); gl.bufferData(gl.ARRAY_BUFFER, dati, gl.DYNAMIC_DRAW);
      gl.viewport(0, 0, this.tela.width, this.tela.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const v of this.strati) {
        const s = v.s, u = v.vao ? this.pc : this.pf;
        quaderno.setTransform(1, 0, 0, 1, 0, 0); if (s.prima) s.prima(quaderno);
        const m = quaderno.getTransform();
        gl.useProgram(u.p); gl.uniform4f(u.T, m.a, m.b, m.c, m.d); gl.uniform2f(u.O, m.e, m.f);
        gl.uniform4f(u.V, 2 / w, -2 / h, -d.x0 * 2 / w - 1, d.y0 * 2 / h + 1);
        if (v.vao) {
          const mezzo = (s.spessore || 1.6) / 2;
          gl.uniform1f(u.X, X); gl.uniform1f(u.S, mezzo); gl.uniform1f(u.E, mezzo + 1 / X); gl.uniform4fv(u.F, v.filo);
          gl.bindVertexArray(v.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, VERTICI, v.quante);
        } else {
          this.aggiorna(v, X, d); gl.uniform4fv(u.R, v.R);
          gl.bindVertexArray(this.vuoto); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      quaderno.setTransform(1, 0, 0, 1, 0, 0);
    }
    // controllo: in alcuni punti il colore dev'essere quello giusto
    riuscito() {
      const { gl, pelo } = this, d = pelo.d, b = new Uint8Array(4);
      return d.prova.every(([x, y, c]) => {
        gl.readPixels(Math.round((x - d.x0) * pelo.scala), this.tela.height - Math.round((y - d.y0) * pelo.scala), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b);
        return b[3] > 250 && (!c || numeri(c).slice(0, 3).every((n, j) => Math.abs(n * 255 - b[j]) < 26));
      });
    }
  }
  Pelo.veloce = pelo => { try { return new Veloce(pelo); } catch (e) { return null; } };
})();
