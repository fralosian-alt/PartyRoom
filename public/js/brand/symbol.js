// Símbolo FraloGames: um "F" duplo que vira dois botões de play e volta.
// Geometria, molas e tempos vêm da animação original; aqui sem ids globais e com parada.
const NS = 'http://www.w3.org/2000/svg';
const K = 96; // pontos por forma (múltiplo de 3)
const HOLD_REST = 2400;
const HOLD_PLAY = 2200;

// Cada forma do F tem três extremidades (canto, ponta do braço, pé da haste) que viram os três
// vértices do play. O contorno entre duas extremidades vira o lado correspondente do triângulo,
// na mesma ordem: as formas "se abrem" em play sem se cruzar.
// caminho, cor, contorno no play, opacidade, extremidades no F, vértices no play (canto, ponta, pé),
// atraso ida, atraso volta, rigidez, entrada x/y, atraso de entrada, flutuação x/y, período, fase, detalhe
const PIECES = [
  ['M91 40C96 31 108 29 120 34L235 82C253 90 251 113 234 122C229 125 223 124 216 121L112 77L95 206C94 216 87 222 77 219L57 212C50 209 47 202 49 194L72 53C74 47 82 41 91 40Z',
    '#7848ff', 12, 1, [[84, 42], [248, 108], [52, 207]], [[52, 60], [140, 135], [52, 210]], 0, .08, 90, -30, -10, .15, 2, -4, 6.4, 1.3],
  ['M112 77L133 87L112 199L95 206Z', '#5f35df', 6, .65, [[112, 77], [133, 87], [95, 206]], [[74, 104], [106, 135], [74, 166]],
    0, .08, 90, -30, -10, .15, 2, -4, 6.4, 1.3, true],
  ['M116 119L204 155C218 161 219 178 205 185L180 197C174 200 168 198 160 194L133 181L124 245C123 254 116 259 107 255L88 246C82 243 80 237 82 229L97 134C99 121 106 115 116 119Z',
    '#ff7626', 12, 1, [[105, 119], [217, 172], [85, 243]], [[158, 60], [248, 135], [158, 210]], .08, 0, 100, 40, 20, .45, 3, 2, 7.1, 1.7],
  ['M116 119L204 155C212 158 216 164 215 171L143 143Z', '#ff9440', 6, .45, [[116, 119], [215, 171], [143, 143]], [[176, 98], [208, 135], [176, 170]],
    .08, 0, 100, 40, 20, .45, 3, 2, 7.1, 1.7, true],
];
const ORNAMENTS = [['M53 158C14 177 13 205 65 222', 13, .1], ['M165 226C239 222 260 198 231 176', 9, .8]];

function parse(d) {
  const tok = d.match(/[MCLZ]|-?\d*\.?\d+/g);
  const pts = [];
  let i = 0, cmd = 'M', x = 0, y = 0;
  const num = () => +tok[i++];
  while (i < tok.length) {
    if (/^[A-Z]$/.test(tok[i])) { cmd = tok[i++]; if (cmd === 'Z') continue; }
    if (cmd === 'C') {
      const [x1, y1, x2, y2, x3, y3] = [num(), num(), num(), num(), num(), num()];
      for (let s = 1; s <= 16; s++) {
        const u = s / 16, v = 1 - u;
        pts.push([v * v * v * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3,
          v * v * v * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3]);
      }
      x = x3; y = y3;
    } else { x = num(); y = num(); pts.push([x, y]); cmd = 'L'; }
  }
  return pts;
}

/** Distribui n pontos ao longo de uma linha aberta (sem repetir o último). */
function resample(P, n) {
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const out = [], fr = [];
  for (let k = 0, s = 0; k < n; k++) {
    const t = (cum[cum.length - 1] * k) / n;
    while (s < P.length - 2 && cum[s + 1] < t) s++;
    const u = (t - cum[s]) / ((cum[s + 1] - cum[s]) || 1);
    out.push([P[s][0] + (P[s + 1][0] - P[s][0]) * u, P[s][1] + (P[s + 1][1] - P[s][1]) * u]);
    fr.push(k / n);
  }
  return { out, fr };
}

function shapeOf([d, , , , ends, corners]) {
  const pts = parse(d);
  const near = ([x, y]) => pts.reduce((best, p, i) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(pts[best][0] - x, pts[best][1] - y) ? i : best), 0);
  const at = ends.map(near);
  const rest = [], play = [];
  for (let side = 0; side < 3; side++) {
    const line = [];
    for (let i = at[side]; ; i = (i + 1) % pts.length) {
      line.push(pts[i]);
      if (i === at[(side + 1) % 3]) break;
    }
    const { out, fr } = resample(line, K / 3);
    const a = corners[side], b = corners[(side + 1) % 3];
    rest.push(...out);
    play.push(...fr.map((u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]));
  }
  return { rest, play };
}

let shapes; // calculado uma vez para todas as cópias
export const getShapes = () => (shapes ??= PIECES.map(shapeOf));

const spring = (x) => ({ x, v: 0, t: x });
function step(s, dt, k) {
  s.v += (k * (s.t - s.x) - 2 * Math.sqrt(k) * .7 * s.v) * dt;
  s.x += s.v * dt;
}
const clamp = (v) => Math.max(0, Math.min(1, v));

/**
 * Insere o símbolo em `host`.
 * mode 'loop': entrada e ciclo contínuo. 'once': parte do F e vira play uma vez.
 * still: desenho parado (movimento reduzido).
 */
export function createSymbol(host, { mode = 'loop', still = false } = {}) {
  const make = (tag, attrs, parent) => {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    parent.appendChild(el);
    return el;
  };
  const svg = make('svg', { viewBox: '0 0 300 270', class: 'fg-symbol', 'aria-hidden': 'true' }, host);
  const orn = ORNAMENTS.map(([d, w, delay]) => {
    const g = make('g', {}, svg);
    const path = make('path', { d, fill: 'none', stroke: '#7848ff', 'stroke-width': w, 'stroke-linecap': 'round', pathLength: 1 }, g);
    if (mode === 'loop' && !still) { path.setAttribute('class', 'fg-draw'); path.style.animationDelay = `${delay}s`; }
    return { g, s: spring(1) };
  });
  const shape = getShapes();
  const intro = mode === 'loop' && !still;
  const pieces = PIECES.map(([, color, stroke, alpha, , , dPlay, dRest, k, ex, ey, dIn, ix, iy, dur, ph, detail]) => ({
    el: make('path', { fill: color, stroke: color, 'fill-opacity': alpha, 'stroke-opacity': alpha, 'stroke-linejoin': 'round' }, svg),
    stroke, dPlay, dRest, k, ex, ey, dIn: intro ? dIn : 0, ix, iy, dur, ph, detail,
    e: spring(0), in: spring(intro ? 1 : 0), pending: null,
  }));

  function draw(t) {
    pieces.forEach((p, i) => {
      const e = p.e.x, calm = still ? 0 : 1 - clamp(e), out = p.in.x;
      const ox = Math.sin((t * 2 * Math.PI) / p.dur + p.ph) * p.ix * calm + p.ex * out;
      const oy = Math.sin((t * 2 * Math.PI) / p.dur + p.ph + 1.2) * p.iy * calm + p.ey * out;
      const { rest, play } = shape[i];
      let d = '';
      for (let k = 0; k < K; k++) {
        d += `${k ? 'L' : 'M'}${(rest[k][0] + (play[k][0] - rest[k][0]) * e + ox).toFixed(1)} ${(rest[k][1] + (play[k][1] - rest[k][1]) * e + oy).toFixed(1)}`;
      }
      p.el.setAttribute('d', `${d}Z`);
      p.el.setAttribute('stroke-width', (p.stroke * clamp(e)).toFixed(2));
      // sombra e brilho somem no meio da passagem, para o movimento ficar limpo
      const detail = p.detail ? clamp(1 - 2.4 * Math.min(clamp(e), 1 - clamp(e))) : 1;
      p.el.style.opacity = (clamp(1 - out * 1.2) * detail).toFixed(3);
    });
    for (const o of orn) {
      const v = clamp(o.s.x);
      o.g.style.opacity = v.toFixed(3);
      o.g.setAttribute('transform', `translate(150 135) scale(${(.5 + .5 * v).toFixed(3)}) translate(-150 -135)`);
    }
  }

  let raf = 0;
  draw(0);
  if (!still) {
    const start = performance.now();
    let last = start, phaseAt = start, playing = false;
    const morph = (toPlay, now) => {
      playing = toPlay;
      phaseAt = now;
      for (const p of pieces) p.pending = { at: now + (toPlay ? p.dPlay : p.dRest) * 1000, val: toPlay ? 1 : 0 };
      for (const o of orn) o.s.t = toPlay ? 0 : 1;
    };
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.max(0, Math.min(.033, (now - last) / 1000));
      last = now;
      if (!svg.getClientRects().length) return; // escondido: não calcula
      const elapsed = now - phaseAt;
      if (!playing && elapsed > (mode === 'once' ? 120 : HOLD_REST)) morph(true, now);
      else if (playing && mode === 'loop' && elapsed > HOLD_PLAY) morph(false, now);
      for (const p of pieces) {
        if (p.pending && now >= p.pending.at) { p.e.t = p.pending.val; p.pending = null; }
        if (now - start >= p.dIn * 1000) p.in.t = 0;
        step(p.e, dt, mode === 'once' ? p.k * 2 : p.k);
        step(p.in, dt, 40);
      }
      for (const o of orn) step(o.s, dt, 60);
      draw((now - start) / 1000);
    };
    raf = requestAnimationFrame(frame);
  }
  return { el: svg, destroy() { cancelAnimationFrame(raf); svg.remove(); } };
}
