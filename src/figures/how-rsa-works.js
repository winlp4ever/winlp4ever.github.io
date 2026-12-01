// Figures for "How RSA works".
// Every number is computed in the browser with BigInt. The example key (p = 61, q = 53,
// e = 17, d = 2753) is the textbook one from Wikipedia's RSA article. Fig 3 times its
// trial division live, so its counts are real and its millisecond figures depend on the machine.
import { S, H, attr, op, seg, lerp, inout, critter, STILL, REDUCED, Figure, define, pills, stepFigure } from './core.js';

const txt = (p, x, y, text, cls = 't2', size = 12, extra = {}) => S('text', { x, y, class: cls, 'font-size': size, text, ...extra }, p);
const box = (p, x, y, w, h, cls = 'f-panel s-rule', extra = {}) => S('rect', { x, y, width: w, height: h, rx: 7, class: cls, 'stroke-width': 1.2, ...extra }, p);
const mid = { 'text-anchor': 'middle' };
// b^e mod m, by square-and-multiply (fig 6 shows the same loop step by step)
const pw = (b, e, m) => { b = BigInt(b); e = BigInt(e); m = BigInt(m); let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = r * b % m; b = b * b % m; e >>= 1n; } return r; };
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const inv = (a, m) => { let [r0, r1, s0, s1] = [m, a, 0, 1]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return ((s0 % m) + m) % m; };
const SUP = (n) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const grp = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ── fig 1 · the whole trip ──────────────────────────────────────────────────
class RsaMail extends Figure {
  constructor() { super(); this.duration = 14; this.poster = 14; }
  build() {
    const svg = this.svgRoot(600, 290, "Bob publishes a public key, Alice locks the number 65 with it into 2790, the locked number crosses the internet past Eve, and only Bob's private key turns it back into 65");
    [[70, 'alice'], [300, 'eve, listening'], [530, 'bob']].forEach(([x, n]) => txt(svg, x, 26, n, 't', 13, mid));
    S('line', { x1: 110, x2: 490, y1: 196, y2: 196, class: 's-rule', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, svg);
    txt(svg, 300, 214, 'the open internet', 't3', 10.5, mid);
    const card = (x, y, a, b, cls) => { const g = S('g', {}, svg); box(g, x, y, 140, 44, cls); txt(g, x + 10, y + 17, a, 't3', 10); txt(g, x + 10, y + 35, b, 't', 12.5); return g; };
    this.pub = card(455, 42, 'public key', 'n = 3233, e = 17', 'f-panel s-green');
    this.priv = card(455, 96, 'private key, kept', 'd = 2753', 'f-panel s-ink3');
    this.copy = card(0, 42, 'bob\'s public key', 'n = 3233, e = 17', 'f-panel s-green');
    this.msg = S('g', {}, svg); this.msgBox = box(this.msg, 20, 100, 100, 32); this.msgT = txt(this.msg, 70, 121, '', 't', 13, mid);
    this.lock = txt(svg, 70, 160, '65¹⁷ mod 3233 = 2790', 't2', 11, mid);
    this.unlock = txt(svg, 530, 160, '2790²⁷⁵³ mod 3233 = 65', 't2', 11, mid);
    this.pk = S('g', {}, svg); critter(S('g', { transform: 'translate(-11 180)' }, this.pk), 2, 'f-ink2'); txt(this.pk, 16, 192, 'c = 2790', 't', 11.5);
    this.eve = S('g', {}, svg); txt(this.eve, 300, 52, 'she sees n = 3233, e = 17', 't3', 11, mid); txt(this.eve, 300, 68, 'and c = 2790', 't3', 11, mid);
    this.note = S('g', {}, svg); txt(this.note, 300, 246, 'to read it she needs d,', 'hand', 15, mid); txt(this.note, 300, 266, 'and d needs the factors of 3233', 'hand', 15, mid);
    this.done = S('g', {}, svg); box(this.done, 480, 226, 100, 32, 'f-panel s-green', { 'stroke-width': 2 }); txt(this.done, 530, 247, 'm = 65', 't', 13, mid);
  }
  label(t) { return t < 1 ? 'bob makes a key pair' : t < 3 ? 'the public key goes out' : t < 6 ? 'alice locks 65' : t < 11 ? '2790 crosses' : 'bob unlocks it'; }
  render(t) {
    op(this.pub, seg(t, 0, 1)); op(this.priv, seg(t, 0, 1));
    op(this.copy, t < 1 ? 0 : 1); attr(this.copy, { transform: `translate(${lerp(455, 0, inout(seg(t, 1, 3))).toFixed(1)} 0)` });
    op(this.msg, t < 6 ? seg(t, 3, 4) : 0);
    this.msgT.textContent = t < 5.5 ? 'm = 65' : 'c = 2790';
    op(this.lock, seg(t, 4, 5.5));
    op(this.pk, t >= 6 && t < 11.2 ? 1 : 0); attr(this.pk, { transform: `translate(${lerp(70, 520, inout(seg(t, 6, 11))).toFixed(1)} 0)` });
    op(this.eve, seg(t, 8, 9)); op(this.note, seg(t, 9, 10));
    op(this.unlock, seg(t, 11, 12.5)); op(this.done, seg(t, 12.5, 13.5));
  }
}

// ── fig 2 · clock arithmetic ────────────────────────────────────────────────
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
class RsaClock extends Figure {
  build() {
    const svg = this.svgRoot(600, 300, 'Clock arithmetic: walking x steps around a clock with n positions lands on x mod n');
    this.cx = 160; this.cy = 150; this.R = 112;
    this.ring = S('g', {}, svg);
    this.arc = S('path', { class: 's-green f-none', 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    this.dot = S('circle', { r: 7, class: 'f-green' }, svg);
    this.l = [[110, 't', 20], [146, 't2', 14], [176, 't2', 14], [214, 't3', 12]].map(([y, c, s]) => txt(svg, 300, y, '', c, s));
    this.n = 12; this.x = 38;
    const bar = pills(this, [[12, 'n = 12'], [7, 'n = 7'], [33, 'n = 33']], 12, (n) => { this.n = n; this.paint(); });
    H('span', { class: 'fc-l', text: 'x' }, bar);
    const s = H('input', { type: 'range', min: 0, max: 99, value: 38, 'aria-label': 'the number x' }, bar);
    s.oninput = () => { this.x = +s.value; this.paint(); };
    this.paint();
  }
  pos(i, r = this.R) { const a = -Math.PI / 2 + 2 * Math.PI * i / this.n; return [this.cx + r * Math.cos(a), this.cy + r * Math.sin(a)]; }
  paint() {
    const { n, x } = this, q = Math.floor(x / n), r = x % n, g = this.ring;
    g.replaceChildren();
    S('circle', { cx: this.cx, cy: this.cy, r: this.R, class: 's-rule f-none', 'stroke-width': 1.2 }, g);
    for (let i = 0; i < n; i++) {
      const [a, b] = this.pos(i), [c, d] = this.pos(i, this.R - 18);
      S('circle', { cx: a, cy: b, r: 2.5, class: 'f-ink3' }, g);
      txt(g, c, d + 4, String(i), i === r ? 't' : 't3', n > 20 ? 9.5 : 12, { ...mid, 'font-weight': i === r ? 700 : 400 });
    }
    const [x0, y0] = this.pos(0), [x1, y1] = this.pos(r);
    attr(this.arc, { d: r ? `M${x0} ${y0} A${this.R} ${this.R} 0 ${r / n > .5 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}` : '' });
    attr(this.dot, { cx: x1.toFixed(1), cy: y1.toFixed(1) });
    this.l[0].textContent = `${x} mod ${n} = ${r}`;
    this.l[1].textContent = `${x} = ${q} × ${n} + ${r}`;
    this.l[2].textContent = `${q} full lap${q === 1 ? '' : 's'}, then ${r} more step${r === 1 ? '' : 's'}`;
    this.l[3].textContent = n === 12 ? `${x} hours after 12:00, the clock shows ${r || 12}` : n === 7 ? `${x} days after a monday is a ${DAYS[r]}` : 'fig 4 uses this clock';
  }
}

// ── fig 3 · multiplying is easy, undoing it isn't ───────────────────────────
const SIZES = [[31, 47], [3109, 4703], [310019, 470021], [3100007, 4700021]]; // n has 4, 8, 12 and 14 digits
const ROWS = [4, 8, 12, 14, 30, 100, 617];
class RsaFactor extends Figure {
  build() {
    const svg = this.svgRoot(600, 336, 'Multiplying two primes takes one step; finding them again from the product by trial division takes a number of tries that grows tenfold for every two digits');
    txt(svg, 20, 26, 'MULTIPLY', 'sl', 11); this.mul = txt(svg, 20, 50, '', 't', 14); this.mulN = txt(svg, 20, 70, '', 't3', 11);
    txt(svg, 20, 104, 'UNDO IT: DIVIDE BY 3, 5, 7, 9, … UNTIL ONE GOES IN', 'sl', 11); this.div = txt(svg, 20, 128, '', 't', 14); this.divN = txt(svg, 20, 148, '', 't3', 11);
    txt(svg, 20, 186, 'TRIES NEEDED, ON A LOG SCALE', 'sl', 11);
    this.X = (lg) => 190 + Math.max(2, lg / 310 * 290);
    this.res = {};
    this.rows = ROWS.map((d, i) => {
      const y = 200 + i * 17;
      txt(svg, 20, y + 9, d === 617 ? '617 digits (2048 bits)' : `${d} digits`, 't2', 10.5);
      return { d, r: S('rect', { x: 190, y, width: 2, height: 10, rx: 2, 'stroke-width': 1 }, svg), v: txt(svg, 196, y + 9, '', 't3', 10) };
    });
    txt(svg, 20, 332, 'green: run in your browser. dashed: √n ÷ 2, estimated', 't3', 9.5);
    this.k = 1;
    pills(this, SIZES.map(([p, q], i) => [i, `${String(p * q).length} digits`]), 1, (i) => { this.k = i; this.started = true; this.run(i); });
    if (STILL) { SIZES.forEach((_, i) => this.run(i)); this.run(1); } else this.show(1);
    this.onVisible = (v) => { if (v && !this.started) { this.started = true; this.run(this.k); } };
  }
  show(i) {
    const [p, q] = SIZES[i], n = p * q;
    this.mul.textContent = `${grp(p)} × ${grp(q)} = ${grp(n)}`;
    this.mulN.textContent = 'one multiplication, instant';
    this.div.textContent = `${grp(n)} = ? × ?`;
    this.divN.textContent = '';
    this.paintRows();
  }
  paintRows() {
    this.rows.forEach(({ d, r, v }, i) => {
      const got = this.res[i], lg = got ? Math.log10(got.tries) : d / 2 - .3;
      attr(r, { width: (this.X(lg) - 190).toFixed(1), class: got ? 'f-green s-green' : 'f-none s-ink3' });
      if (got) r.removeAttribute('stroke-dasharray'); else attr(r, { 'stroke-dasharray': '3 2' });
      attr(v, { x: (this.X(lg) + 6).toFixed(1) });
      v.textContent = got ? `${grp(got.tries)} tries, ${got.ms < 1 ? '<1' : Math.round(got.ms)} ms` : `about 10${SUP(Math.round(d / 2 - .3))}`;
    });
  }
  run(i) {
    const [p, q] = SIZES[i], n = p * q, token = this.token = {};
    this.show(i);
    let d = 3, tries = 0, ms = 0;
    const step = (budget) => {
      const t0 = performance.now();
      for (let k = 0; k < budget && n % d; k++) { d += 2; tries++; }
      ms += performance.now() - t0;
      const found = n % d === 0;
      this.divN.textContent = found ? `found ${grp(d)} after ${grp(tries + 1)} tries, ${ms < 1 ? 'under a millisecond' : Math.round(ms) + ' ms'}` : `trying ${grp(d)}…  ${grp(tries)} tries so far`;
      if (found) { this.div.textContent = `${grp(n)} = ${grp(d)} × ${grp(n / d)}`; this.res[i] = { tries: tries + 1, ms }; this.paintRows(); }
      return found;
    };
    if (STILL || REDUCED) return step(1e9);
    const tick = () => { if (this.token === token && !step(120000)) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }
}

// ── fig 4 · powers come round again ─────────────────────────────────────────
class RsaCycle extends Figure {
  build() {
    const svg = this.svgRoot(600, 380, 'A table of m to the power k, mod 33, for every m from 0 to 32 and k from 1 to 21. Column 21 is identical to column 1 in every row');
    const X0 = 70, W = 24, Y0 = 108, RH = 7.4, N = 33, K = 21;
    this.X0 = X0; this.W = W; this.Y0 = Y0; this.RH = RH;
    txt(svg, 20, 24, 'mᵏ mod 33', 'sl', 11);
    for (let k = 1; k <= K; k++) txt(svg, X0 + (k - 1) * W + W / 2, 40, k, k === 1 || k === K ? 't' : 't3', 9.5, mid);
    txt(svg, X0 - 8, 40, 'k', 't3', 9.5, { 'text-anchor': 'end' });
    this.lab = txt(svg, X0 - 8, 63, '', 't', 11, { 'text-anchor': 'end' });
    this.cells = Array.from({ length: K }, (_, k) => { box(svg, X0 + k * W + 1, 48, W - 2, 22, 'f-panel s-rule', { rx: 4 }); return txt(svg, X0 + k * W + W / 2, 63, '', 't', 10, mid); });
    const heat = S('g', {}, svg);
    for (let m = 0; m < N; m++) for (let k = 1; k <= K; k++) {
      const v = Number(pw(m, k, N));
      S('rect', { x: X0 + (k - 1) * W + 1, y: Y0 + m * RH, width: W - 2, height: RH - 1, class: 'f-ink', 'fill-opacity': (.06 + .8 * v / 32).toFixed(2) }, heat);
    }
    [1, K].forEach((k) => box(svg, X0 + (k - 1) * W - 1, 45, W + 2, Y0 + N * RH - 41, 'f-none s-green', { 'stroke-width': 2, rx: 5 }));
    txt(svg, X0 - 8, Y0 + 6, 'm = 0', 't3', 9.5, { 'text-anchor': 'end' });
    txt(svg, X0 - 8, Y0 + N * RH - 1, '32', 't3', 9.5, { 'text-anchor': 'end' });
    this.sel = S('rect', { x: X0 - 2, width: K * W + 4, height: RH + 2, rx: 2, class: 'f-none s-ink', 'stroke-width': 1.5 }, svg);
    this.rowLab = txt(svg, X0 + K * W + 8, 0, '', 't', 9.5);
    for (let m = 0; m < N; m++) {
      const r = S('rect', { x: X0, y: Y0 + m * RH, width: K * W, height: RH, fill: 'none', 'pointer-events': 'all', style: 'cursor:pointer' }, svg);
      r.addEventListener('pointerenter', () => this.pick(m)); r.addEventListener('pointerdown', () => this.pick(m));
    }
    txt(svg, 20, 374, 'darker = bigger remainder. hover or tap a row to read it.', 't3', 10);
    this.bar = pills(this, [[2, 'm = 2'], [5, 'm = 5'], [7, 'm = 7'], [10, 'm = 10']], 7, (m) => this.pick(m));
    this.pick(7);
  }
  pick(m) {
    this.bar.querySelectorAll('.pill').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === `m = ${m}`)));
    this.lab.textContent = `m = ${m}`;
    this.cells.forEach((c, k) => { c.textContent = pw(m, k + 1, 33); });
    const y = this.Y0 + m * this.RH;
    attr(this.sel, { y: y - 1 }); attr(this.rowLab, { y: y + 6 }); this.rowLab.textContent = m;
  }
}

// ── fig 5 · making a key pair ───────────────────────────────────────────────
const CARDS = [
  { x: 20, y: 30, t: 'prime p', v: '61', sub: 'picked at random' },
  { x: 20, y: 110, t: 'prime q', v: '53', sub: 'picked at random' },
  { x: 230, y: 30, t: 'modulus n = p × q', v: '3233', sub: '61 × 53', pub: 1 },
  { x: 230, y: 110, t: 'φ = (p − 1)(q − 1)', v: '3120', sub: '60 × 52' },
  { x: 440, y: 30, t: 'public exponent e', v: '17', sub: 'gcd(17, 3120) = 1', pub: 1 },
  { x: 440, y: 110, t: 'private exponent d', v: '2753', sub: '17×2753 = 15×3120+1' },
];
const EDGES = [[0, 2], [1, 2], [0, 3], [1, 3], [3, 4], [3, 5], [4, 5]];
const KEY_FRAMES = [
  [2, 'Pick two primes, p = 61 and q = 53. They stay secret. A real 2048-bit key uses two random primes of about 309 digits each.'],
  [3, 'Multiply them: n = 3233. n goes into the public key. Anyone can see it, and nobody can quickly split it back into 61 × 53.'],
  [4, 'Work out φ = (61 − 1) × (53 − 1) = 3120. You can only compute it if you know p and q. Fig 4 shows what it counts.'],
  [5, 'Pick e = 17. The only rule is that e shares no factor with 3120. Real keys almost always use e = 65537.'],
  [6, 'Find d so that 17 × d leaves remainder 1 when divided by 3120. The extended Euclidean algorithm gives d = 2753: 17 × 2753 = 46801 = 15 × 3120 + 1.'],
  [7, 'Done. The public key is (3233, 17) and the private key is 2753. p, q and φ can be thrown away: anyone who learns them can rebuild d.'],
];
function drawKeys(g, B, A, e) {
  g.replaceChildren();
  const k = Math.min(B.k, 6), fresh = (i) => (A && i >= A.k ? e : 1);
  const fade = (i) => (B.k === 7 && i !== 5 && !CARDS[i].pub ? lerp(1, .3, A && A.k < 7 ? e : 1) : 1);
  EDGES.forEach(([a, b]) => {
    if (b >= k) return;
    const A1 = CARDS[a], B1 = CARDS[b], v = A1.x === B1.x;
    op(S('line', { x1: v ? A1.x + 70 : A1.x + 140, y1: v ? A1.y + 60 : A1.y + 30, x2: v ? B1.x + 70 : B1.x, y2: v ? B1.y : B1.y + 30, class: 's-ink3', 'stroke-width': 1.2 }, g), fresh(b) * .8);
  });
  CARDS.slice(0, k).forEach((c, i) => {
    const h = S('g', {}, g);
    box(h, c.x, c.y, 140, 60, c.pub ? 'f-panel s-green' : 'f-panel s-ink3', { 'stroke-width': c.pub ? 2 : 1.2, 'stroke-dasharray': c.pub ? null : '4 3' });
    txt(h, c.x + 10, c.y + 16, c.t, 't3', 10);
    txt(h, c.x + 130, c.y + 39, c.pub ? 'public' : 'secret', c.pub ? 't f-green-t' : 't3', 10, { 'text-anchor': 'end' });
    txt(h, c.x + 10, c.y + 39, c.v, 't', 18);
    txt(h, c.x + 10, c.y + 53, c.sub, 't3', 9.5);
    op(h, fresh(i) * fade(i));
  });
  if (B.k === 7) {
    const s = S('g', {}, g);
    S('rect', { x: 20, y: 194, width: 4, height: 16, rx: 2, class: 'f-green' }, s);
    txt(s, 32, 207, 'public key  (n, e) = (3233, 17)', 't', 13);
    txt(s, 330, 207, 'private key  d = 2753', 't', 13);
    op(s, A && A.k < 7 ? e : 1);
  }
}
class RsaKeys extends Figure {
  build() {
    const svg = this.svgRoot(600, 292, 'Making an RSA key pair step by step: primes 61 and 53, n = 3233, phi = 3120, e = 17, d = 2753');
    this.idleText = 'interactive';
    this.frames = KEY_FRAMES.map(([k, text]) => ({ k, text }));
    stepFigure(this, svg, 244, drawKeys);
    this.step.set(this.frames.length, STILL ? this.frames.length - 1 : 0);
  }
}

// ── fig 6 · square and multiply ─────────────────────────────────────────────
function powFrames(m, e, n) {
  const bits = e.toString(2), N = BigInt(n), M = BigInt(m);
  const fr = [{ i: 0, r: 1n, ex: 0, mul: 0, bits, m, n, e, text: `To work out ${m}${SUP(e)} mod ${n}, write ${e} in binary, ${bits}, and read it from the left. Start with 1.` }];
  let r = 1n, ex = 0, mul = 0;
  [...bits].forEach((b, j) => {
    const prev = r, pex = ex;
    if (j) { r = r * r % N; mul++; }
    const sq = r; ex *= 2;
    if (b === '1') { r = r * M % N; ex += 1; if (j) mul++; }
    const text = j === 0 ? `The first bit is always 1: take ${m} itself. That is ${m}¹.`
      : b === '1' ? `Bit ${j + 1} is 1: square, ${prev}² mod ${n} = ${sq}, then multiply by ${m} to get ${r}. The exponent goes from ${pex} to ${pex} × 2 + 1 = ${ex}.`
        : `Bit ${j + 1} is 0: only square, ${prev}² mod ${n} = ${r}. The exponent doubles, from ${pex} to ${ex}.`;
    fr.push({ i: j + 1, r, ex, mul, bits, m, n, e, text });
  });
  fr.push({ ...fr.at(-1), text: `Done: ${m}${SUP(e)} mod ${n} = ${r}, in ${mul} multiplications. Multiplying by ${m} over and over would take ${grp(e - 1)}. No number along the way is bigger than ${n} × ${n}.` });
  return fr;
}
function drawPow(g, B) {
  g.replaceChildren();
  const L = B.bits.length, W = 34, x0 = 300 - (L * W) / 2;
  txt(g, 20, 24, `EXPONENT ${B.e} IN BINARY`, 'sl', 11);
  [...B.bits].forEach((b, j) => {
    const done = j < B.i, cur = j === B.i - 1;
    box(g, x0 + j * W + 2, 36, W - 4, 30, cur ? 'f-green s-green' : done ? 'f-panel s-ink' : 'f-panel s-rule', { rx: 5 });
    txt(g, x0 + j * W + W / 2, 56, b, cur ? 't f-bg' : done ? 't' : 't3', 15, { ...mid, 'font-weight': cur ? 700 : 400 });
  });
  txt(g, 300, 116, B.i ? `${B.m}${SUP(B.ex)} mod ${B.n} = ${B.r}` : '1', 't', 22, mid);
  txt(g, 300, 140, B.i ? `bits read so far: ${B.bits.slice(0, B.i)}, which is ${B.ex}` : 'no bits read yet', 't3', 11, mid);
  const bar = (y, n, cls, label) => {
    txt(g, 20, y + 10, label, 't2', 10.5);
    S('rect', { x: 230, y, width: Math.max(2, 350 * n / (B.e - 1)), height: 12, rx: 3, class: cls }, g);
  };
  bar(160, B.mul, 'f-green', `square and multiply: ${B.mul}`);
  bar(180, B.e - 1, 'f-rule', `one at a time: ${grp(B.e - 1)}`);
}
class RsaPower extends Figure {
  build() {
    const svg = this.svgRoot(600, 262, 'Square-and-multiply: computing a large power mod n by reading the exponent in binary, one squaring per bit and one extra multiplication per 1 bit');
    this.idleText = 'interactive';
    const sets = { lock: [65, 17, 3233], unlock: [2790, 2753, 3233] };
    pills(this, [['lock', 'lock: 65¹⁷'], ['unlock', 'unlock: 2790²⁷⁵³']], 'lock', (v) => this.load(sets[v]));
    stepFigure(this, svg, 220, drawPow);
    this.load(sets.lock);
  }
  load(s) { this.frames = powFrames(...s); this.step.set(this.frames.length, STILL ? this.frames.length - 1 : 0); }
}

// ── fig 7 · a toy RSA you can type into ─────────────────────────────────────
const PAIRS = [[61, 53], [101, 113], [251, 241]];
class RsaToy extends Figure {
  build() {
    const svg = this.svgRoot(600, 256, 'Encrypting each letter of a short message with a small RSA key and decrypting it again');
    this.head = txt(svg, 20, 24, '', 'sl', 11);
    this.ys = [60, 88, 116, 144, 172];
    ['letter', 'm = its code', 'c = mᵉ mod n', 'cᵈ mod n', 'letter'].forEach((l, i) => txt(svg, 20, this.ys[i], l, i === 2 ? 't' : 't3', 11));
    this.g = S('g', {}, svg);
    this.note = txt(svg, 300, 222, '', 'hand', 15, mid);
    this.pair = 0;
    const bar = pills(this, PAIRS.map(([p, q], i) => [i, `p, q = ${p}, ${q}`]), 0, (i) => { this.pair = i; this.paint(); });
    this.input = H('input', { type: 'text', value: 'HELLO', maxlength: 10, 'aria-label': 'Message to encrypt, up to 10 characters', class: 'fc-text', style: 'width:13ch' }, bar);
    this.input.oninput = () => this.paint();
    this.paint();
  }
  paint() {
    const [p, q] = PAIRS[this.pair], n = p * q, phi = (p - 1) * (q - 1);
    const e = [3, 5, 17, 257, 65537].find((x) => x < phi && gcd(x, phi) === 1), d = inv(e, phi);
    this.head.textContent = `P = ${p} · Q = ${q} · N = ${n} · E = ${e} · D = ${d}`;
    const chars = [...this.input.value].filter((c) => c.charCodeAt(0) >= 32 && c.charCodeAt(0) < 127).slice(0, 10);
    const count = {}; chars.forEach((c) => { count[c] = (count[c] || 0) + 1; });
    const g = this.g, W = Math.min(44, 440 / Math.max(chars.length, 1));
    g.replaceChildren();
    chars.forEach((ch, i) => {
      const x = 150 + i * W + W / 2, m = ch.charCodeAt(0), c = pw(m, e, n), back = pw(c, d, n);
      if (count[ch] > 1) box(g, x - W / 2 + 2, this.ys[2] - 16, W - 4, 23, 'f-none s-green', { 'stroke-width': 2, rx: 5 });
      [ch === ' ' ? '␣' : ch, m, c, back, String.fromCharCode(Number(back))].forEach((v, r) => txt(g, x, this.ys[r], String(v), r === 2 ? 't' : r === 0 || r === 4 ? 't' : 't2', r === 0 || r === 4 ? 14 : 11, mid));
    });
    this.note.textContent = !chars.length ? 'type something' : Object.values(count).some((v) => v > 1) ? 'same letter in, same number out: an eavesdropper can see that' : 'try a word with a repeated letter';
  }
}

define({ 'rsa-mail': RsaMail, 'rsa-clock': RsaClock, 'rsa-factor': RsaFactor, 'rsa-cycle': RsaCycle, 'rsa-keys': RsaKeys, 'rsa-power': RsaPower, 'rsa-toy': RsaToy });
