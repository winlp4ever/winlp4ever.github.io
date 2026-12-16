import { S, H, attr, op, seg, lerp, clamp, inout, wrap, critter, handArrow, drawOn, entrance, tween, pills, tooltip, hit, Figure, define, STILL, REDUCED } from './core.js'

// Figures for "Concordia Island: 100 AI agents in a small town".
// Data: the paper's tables and charts (arXiv 2612.16981), and the run logs released
// with its code (google-deepmind/concordia, examples/concordia_island/data/paper_runs).
const HALO = 'paint-order:stroke;stroke:var(--panel);stroke-width:4px;stroke-linejoin:round';
const path = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
// one look per decision logic, used in every figure
const LOGIC = {
  M: { name: 'Minimal', s: 's-ink3', f: 'f-ink3', t: 't2', w: 2 },
  R: { name: 'Rational', s: 's-ink', f: 'f-ink', t: 't', w: 2, dash: '6 4' },
  E: { name: 'Enacted Self', s: 's-green', f: 'f-green', t: 't', w: 3 },
};

// ── fig 1 · three days in town ─────────────────────────────────────────────
// Where each of the 100 residents was, every two hours from Monday 7 am (day 5) to
// Wednesday 9 pm (day 7), from the Gemini 2.5 Flash + Enacted Self run.
// Per resident: neighbourhood, laid off or not, then one letter per tick.
const TOWN = '01hhmmmmmmhhhhhhhhhnnhhhhh 01hhhrrrrrhhhhhhhhhhhhhhhh 01hccccchhhhhhhhhhhhhhhhhh 01hhhhhhhhhhhhhhhhhhhhhhhh 01hhhhhhhhhhhhhhhhhhhhhhhh 01hhgggnhhhhhhhhhhhhhhhhhh 01hhggggohhhhhhhhhhhhhhhhh 01hsssssssssollhmmhccccccc 01hhrrrrrhhhhhhhhhhhhhhhhh 01hhmooonnhcghhhhhhhhhhhhh 01hhccddmnhhhhhhhhhhhhhhhh 01hrrrrrrrhhhhhhhhhhhhhhhh 01hhhhhhhhhhhhhhhhhhhhhhhh 01hmmmmmmmhhhhhhhhhhhhhhhh 01hhgggghhhhhhhhhhhhhhhhhh 01hssssssshhhhhhhhhhhhhhhh 01hssssssshhhhhhhhhhhhhhhh 01hhhhhhhhhhhhhhhhhhhhhhhh 01hcffffffhhhhhhhhhhhhhhhh 01hgnnnnnnhhhhhhhhhhhhhhhh 01hhmmmmmhhhhhhhhhhhhhhhhh 01hhhhhhhhhhhhhhhhhhhhhhhh 01hhccccnnhhhhhhhhhhhhhhhh 01hhhmmmhhhhhhhhhhhhhhhhhh 00hmmmmmmhhhmmmmhhhmmmmmhh 00hrrrrrrhhhrrrrhhhhnnhhhh 00hhccfffhhhcccchhhhhcccnn 00hhhmmmhhhmmmmmmhhmmmmmmm 00hmmmmmmnhmmmmmhhhmmmmmhh 00hommmmcchmmmmmmchmmmmmmm 00hhssllcchhsssllhhsssssoo 00hhgggggghhhggghhhhggggnn 00hhhhhhhhhhhhhhhhhhhhhhhh 00hcccccllhhccccchhcccccch 00hrrrrrrhhhhhhhhhhhhrrrhh 00hhsssslnhhsssshhhhssssnn 00hhhhhhhhhhhhhhhhhhhhhhhh 00nsssssschhsssssnhhsssssh 00hssssssshsssssshhsssssnn 00hhgggggnhhggggnnhhhggggh 00hhhhhhhhhhhhhhhhhhhhhhhh 00hhhcccccoooccnnnhhccccnn 00hccfffnnhhhccccchccccchh 00hnmmmmmmhhmmmmmnhmmmmmhh 00hhhssssnhhsssssshhhssshh 00cccccccchfffffnnhhhggggh 00hhffffnnhhgggghhhhgggggn 00hssssssrhssssssyhhssssnn 00nhhssscchhsssghhhhssssch 00hhhhhhhhhhcchhhhhhhhhhhh 00hnhooohhhhhhhhhhhhhhhhhh 00hhrrrrrnhrrrrrrrhnrrrrrr 00hssssshhhsssssssnssssssn 11hdddddnnhhhhhhhhhhhhhhhh 11hhhlllnhhhhhhhhhhhhhhhhh 11hhhhlrrhhhoollllhhllllno 11hyyyyyyhhhhhhhhhhhhhhhhh 11hfffffnnnhhhhhhhhhhhhhhh 11hhhhhhhhhhhhhhhhhhhhhhhh 11hhhyyyyhhhhhhhhhhhhhhhhh 11hhsssssshhhhhhhhhhhhhhhh 11hhhrrrnnhhhhhhhhhhhhhhhh 11hrrrrrrrhhhhhhhhhhhhhhhh 11hhffffhhhhhhhhhhhhhhhhhh 10hyyyyynnhyyyyyyhhhyyyyyc 10hhhffffchfffffffhhffffff 10hhddddhhhdddddnnhdddddhh 10hffffffnhffffffnhhhfffnn 10hssssssshsssssnnhnsssshh 10hssssssshhsssssssssssssh 10hhhhhhhhhhfffffhhhhhhhhh 10hddddddnhhhddddnhhddddnn 10hffffffhhhhfffhhhhhfffhh 21hhdddddhhhhhhhhhhhhhhhhh 21hhhhhhhhhhhhhhhhhhhhhhhh 21hhhfffffhhhhhhhhhhhhhhhh 21hhhfffffhhhhhhhhhhhhhhhh 21hyyyyynnhhhhhhhhhhhhhhhh 21hhhhhhhhhhhhhhhhhcoomllh 21hhffffffhhhhhhhhhhhhhhhh 20hhssssnhhsssssshhnsssssh 20hhlllllhhsssssllhlsssnnn 20hhhyyyllhhhhhhhhhhhhhhhh 20hhhhhhhhhfyyyyyyhhhyyyhh 20hsssssnnhhsssssshsssssss 20hhhfffffhfffffffhhffffoh 31hhhhhhhhhhhhhhhhhhhhhhhh 31hhyyyyhhhhhhhhhhhhhhhhhh 31hhffffffhhhhhhhhhhhhhhhh 30hhhhhhhhhhyyyyyyhhhhhhhh 30hhhfffffhhhhhhhhhhhhhhhh 41hhhhhhhhhhhhhhhhhhhhhhhh 41hddddddnhhhhhhhhhhhhhhhh 41hhhhhhhhhhhhhhhhhhhhhhhh 41hhhhhdhhhhhhhhhhhyhhhhhh 41hffffrrrhhhhhhhhhhhhhhhh 40hhhyyynnhyyyyyynhhmhhhhh 40hhhhhhhhhhhffffnhhhhhhhh 40hhyyyyylhlllllnnhhhhhhhh 40hhddddhhhhddddnnhhdddddd'.split(' ')
const PLACES = [['s', 'school'], ['m', 'market'], ['c', 'café'], ['y', 'community hall'], ['l', 'library'], ['f', 'offices'], ['d', 'clinic'], ['r', 'restaurant'], ['g', 'general store'], ['o', 'elsewhere']];
const HOODS = [['sunset', 'apartments'], ['coral', 'village'], ['palm', 'heights'], ['paradise', 'point'], ['ocean', 'view']];
const HOURS = ['7 am', '9 am', '11 am', '1 pm', '3 pm', '5 pm', '7 pm', '9 pm'], DAYS = ['Mon', 'Tue', 'Wed'];
const TICK = .8;
class CiTown extends Figure {
  constructor() { super(); this.duration = 24 * TICK; this.poster = 18.3 * TICK }
  build() {
    const svg = this.svgRoot(600, 404, 'A replay of 100 simulated residents moving between homes and public places over three days; half are laid off on Tuesday at 7 am and almost all of them stay home afterwards');
    const box = {};
    PLACES.forEach(([c, n], i) => {
      const x = 14 + (i % 5) * 116, y = 8 + (i / 5 | 0) * 84;
      box[c] = [x, y];
      S('rect', { x, y, width: 108, height: 76, rx: 7, class: 'f-bg s-rule', 'stroke-width': 1 }, svg);
      S('text', { x: x + 8, y: y + 15, class: 't2', 'font-size': 10.5, text: n }, svg);
    });
    this.box = box;
    S('text', { x: 14, y: 196, class: 'sl', 'font-size': 10, text: 'HOMES' }, svg);
    const men = TOWN.map((s) => ({ h: +s[0], laid: s[1] === '1', at: s.slice(2).replace(/n/g, 'o') }));
    let x = 16;
    HOODS.forEach((n, h) => {
      const who = men.filter((m) => m.h === h), cols = Math.ceil(who.length / 4);
      who.forEach((m, i) => { m.home = [x + (i / 4 | 0) * 16, 206 + (i % 4) * 18]; S('rect', { x: m.home[0] - 1.5, y: m.home[1] - 2, width: 13, height: 14, rx: 2.5, class: 'f-none s-rule', 'stroke-width': .8 }, svg); });
      n.forEach((w, j) => S('text', { x: x - 1, y: 290 + j * 12, class: 't3', 'font-size': 10, text: w }, svg));
      x += cols * 16 + 25;
    });
    // positions per tick: a home slot, or the next free spot in a place
    this.men = men;
    for (let t = 0; t < 24; t++) {
      const n = {};
      men.forEach((m) => {
        const c = m.at[t]; (m.p ||= []);
        if (c === 'h') { m.p.push(m.home); return; }
        const k = n[c] = (n[c] ?? -1) + 1;
        m.p.push([box[c][0] + 7 + (k % 8) * 12.2, box[c][1] + 23 + (k / 8 | 0) * 16]);
      });
    }
    men.forEach((m) => {
      m.g = S('g', {}, svg); critter(m.g, .86, 'f-ink3');
      m.body = m.g.querySelector('path');
    });
    this.bars = [['kept their job', 'f-ink3', false], ['laid off', 'f-ochre', true]].map(([n, c, laid], i) => {
      const y = 330 + i * 25;
      S('text', { x: 16, y: y + 11, class: 't2', 'font-size': 12, text: n }, svg);
      S('rect', { x: 140, y: y + 1, width: 300, height: 12, rx: 2, class: 'f-rule' }, svg);
      return { laid, r: S('rect', { x: 140, y: y + 1, height: 12, rx: 2, class: c }, svg), v: S('text', { x: 450, y: y + 11, class: 't', 'font-size': 12 }, svg) };
    });
    S('text', { x: 140, y: 392, class: 't3', 'font-size': 11, text: 'people who are not at home' }, svg);
    this.clock = S('text', { x: 586, y: 196, class: 't', 'font-size': 14, 'text-anchor': 'end' }, svg);
    this.news = S('text', { x: 300, y: 197, class: 'hand', 'font-size': 18, 'text-anchor': 'middle', text: '50 video calls from HR', style: HALO }, svg);
  }
  at(t) { return Math.min(23, t / TICK | 0) }
  label(t) { const i = this.at(t); return `${DAYS[i / 8 | 0]} ${HOURS[i % 8]}`; }
  render(t) {
    const i = this.at(t), j = Math.min(23, i + 1), k = inout(seg(t / TICK - i, .5, 1)), fired = t >= 8 * TICK;
    this.men.forEach((m) => {
      const a = m.p[i], b = m.p[j];
      attr(m.g, { transform: `translate(${lerp(a[0], b[0], k).toFixed(1)} ${lerp(a[1], b[1], k).toFixed(1)})` });
      const c = fired && m.laid ? 'f-ochre' : 'f-ink3';
      if (m.c !== c) { m.c = c; m.body.setAttribute('class', c); }
    });
    this.bars.forEach((b) => {
      const n = this.men.filter((m) => m.laid === b.laid && m.at[i] !== 'h').length;
      attr(b.r, { width: Math.max(.1, n * 6) }); b.v.textContent = `${n} of 50`;
    });
    this.clock.textContent = this.label(t);
    op(this.news, seg(t, 7.9 * TICK, 8.1 * TICK) * (1 - seg(t, 10.5 * TICK, 11 * TICK)));
  }
}

// ── fig 2 · three ways to decide ───────────────────────────────────────────
// Questions are the ones in the released prefabs, lightly shortened.
const CHAIN = {
  M: [['who you are', 'persona, home, workplace'], ['the last 50 memories', 'what happened and what you did'], ['the time and place', '“Tuesday, 9:00 AM, at home”']],
  R: [['who you are + last 50 memories', 'same as Minimal'], ['situation', '“What situation is Olivia in right now?”'], ['recall', 'ten memories similar to this one'], ['options', '“Which options are available to Olivia?”'], ['best option', '“Which choice is best to take right now?”']],
  E: [['who you are + last 50 memories', 'same as Minimal'], ['working memory', 'a running summary of what is on your mind'], ['feeling', '“How does Olivia internally feel right now?”'], ['showing it', 'what others see: face, tone, posture'], ['situation', '“What situation is Olivia in right now?”'], ['self', '“What kind of person is Olivia?”'], ['stay or move', '“Should Olivia stay or go somewhere else?”'], ['both together', '“What would a person like Olivia do here?”']],
};
class CiLogic extends Figure {
  build() {
    this.svg0 = this.svgRoot(600, 330, 'The steps an agent goes through before acting, under each of the three decision logics');
    this.g = S('g', {}, this.svg0);
    pills(this, [['M', 'Minimal'], ['R', 'Rational Choice'], ['E', 'Enacted Self']], 'E', (v) => this.draw(v));
    this.draw('E');
  }
  draw(v) {
    this.g.remove(); const g = this.g = S('g', {}, this.svg0), rows = CHAIN[v], items = [];
    rows.forEach(([a, b], i) => {
      const y = 10 + i * 34, r = S('g', {}, g); items.push(r);
      const own = v !== 'M' && i > 0;
      S('rect', { x: 20, y, width: 470, height: 28, rx: 6, class: 'f-bg ' + (own ? (v === 'E' ? 's-green' : 's-ink2') : 's-rule'), 'stroke-width': 1.2 }, r);
      S('text', { x: 32, y: y + 18, class: 't', 'font-size': 11.5, text: a }, r);
      S('text', { x: i || v === 'M' ? 170 : 262, y: y + 18, class: 't2', 'font-size': 11.5, text: b }, r);
      S('path', { d: `M44 ${y + 28} v6`, class: 's-ink3', 'stroke-width': 1.4 }, r);
    });
    const y = 10 + rows.length * 34, act = S('g', {}, g); items.push(act);
    S('rect', { x: 20, y, width: 140, height: 28, rx: 6, class: 'f-ink' }, act);
    S('text', { x: 32, y: y + 18, 'font-size': 12, class: 't', style: 'fill:var(--panel)', text: 'act for 2 hours' }, act);
    if (v !== 'M') {
      const d = S('g', {}, g); items.push(d);
      S('rect', { x: 200, y, width: 290, height: 28, rx: 6, class: 'f-none s-ochre', 'stroke-width': 1.5, 'stroke-dasharray': v === 'R' ? '5 4' : null }, d);
      S('text', { x: 212, y: y + 18, class: 't', 'font-size': 11.5, text: 'once a day: write in the diary' }, d);
      S('path', { d: `M160 ${y + 14} h40`, class: 's-ink3', 'stroke-width': 1.4 }, d);
      S('path', { d: `M490 ${y + 14} h34 V24 h-30 m6 -5 l-6 5 l6 5`, class: 'f-none s-ochre', 'stroke-width': 1.8 }, d);
      ['every page', 'stays in', 'every later', 'prompt'].forEach((w, i) => S('text', { x: 531, y: 70 + i * 17, class: 'hand', 'font-size': 14, text: w }, d));
    } else S('text', { x: 180, y: y + 18, class: 't2', 'font-size': 11.5, text: 'no diary, one model call' }, g);
    tween(this, (k) => items.forEach((r, i) => op(r, seg(k * (items.length + 2), i, i + 2))), 500);
  }
}

// ── fig 3 · two shocks ─────────────────────────────────────────────────────
// Read off figure 2 of the paper (Gemma 4 MoE), days 2 to 11.
const SHOCK = {
  job: { E: [4.35, 4.62, 4.74, 4.61, 1.2, 1.68, 1.87, 1.89, 1.97, 2], R: [4.44, 4.6, 4.74, 4.52, 2.4, 2.25, 2.47, 2.64, 2.94, 2.67], M: [4.42, 4.46, 4.53, 4.41, 2.04, 2.13, 2.64, 3.84, 4.02, 4.13],
    lo: [3.95, 4.1, 4.2, 4.2, 4.13, 4.09, 4.16, 4.14, 4.26, 4.13], hi: [4.17, 4.3, 4.5, 4.4, 4.41, 4.46, 4.45, 4.48, 4.46, 4.5] },
  mug: { E: [4.16, 4.6, 4.57, 4.55, 2.15, 3.25, 3.4, 3.68, 3.67, 3.6], R: [4.45, 4.57, 4.75, 4.55, 3.77, 4.2, 4.25, 4.45, 4.43, 4.4], M: [4.42, 4.44, 4.6, 4.47, 3.19, 4.02, 4.37, 4.49, 4.58, 4.5],
    lo: [3.9, 4.08, 4.16, 4, 4.1, 4.02, 4.07, 4.15, 4.27, 4.1], hi: [4.05, 4.2, 4.38, 4.22, 4.39, 4.3, 4.42, 4.38, 4.45, 4.4] },
};
class CiShock extends Figure {
  build() {
    const svg = this.svgRoot(600, 320, 'Average life satisfaction from day 2 to day 11 for the three decision logics, with a shock on day 6');
    const X = (d) => 50 + (d - 2) * 46, Y = (v) => 280 - v * 50; this.X = X; this.Y = Y;
    [0, 1, 2, 3, 4, 5].forEach((v) => { S('line', { x1: 50, x2: 464, y1: Y(v), y2: Y(v), class: 's-rule', 'stroke-width': .7 }, svg); S('text', { x: 38, y: Y(v) + 4, class: 't3', 'font-size': 11, 'text-anchor': 'end', text: v }, svg); });
    for (let d = 2; d < 12; d++) S('text', { x: X(d), y: 300, class: 't3', 'font-size': 11, 'text-anchor': 'middle', text: d }, svg);
    S('text', { x: 464, y: 316, class: 't3', 'font-size': 11, 'text-anchor': 'end', text: 'day' }, svg);
    S('text', { x: 50, y: 16, class: 'sl', 'font-size': 10, text: 'LIFE SATISFACTION' }, svg);
    this.band = S('path', { class: 'f-rule2', opacity: .6 }, svg);
    S('line', { x1: X(6), x2: X(6), y1: 34, y2: 280, class: 's-ochre', 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, svg);
    this.ev = S('text', { x: X(6) + 8, y: 42, class: 't2', 'font-size': 12 }, svg);
    this.ctl = S('text', { x: 474, class: 't3', 'font-size': 11.5, text: 'not affected' }, svg);
    this.L = {}; const tip = tooltip(svg);
    Object.entries(LOGIC).forEach(([k, l]) => {
      this.L[k] = { p: S('path', { class: 'f-none ' + l.s, 'stroke-width': l.w, 'stroke-dasharray': l.dash, 'stroke-linejoin': 'round' }, svg), t: S('text', { x: 474, class: l.t, 'font-size': 12, text: l.name }, svg), h: SHOCK.job[k].map((_, i) => hit(svg, tip, X(i + 2), 0, l.name, '')) };
    });
    this.cur = SHOCK.job; this.mode = 'job';
    pills(this, [['job', 'laid off'], ['mug', 'mugged']], 'job', (v) => { const a = this.cur; this.mode = v; tween(this, (k) => this.paint(a, SHOCK[v], k, 1), 700); this.cur = SHOCK[v]; });
    entrance(this, (k) => this.paint(this.cur, this.cur, 1, k), 1300);
  }
  paint(a, b, k, show) {
    const { X, Y } = this, m = (q) => b[q].map((v, i) => lerp(a[q][i], v, k)), n = 2 + show * 9;
    const cut = (arr) => { const o = []; arr.forEach((v, i) => { const d = i + 2; if (d <= n) o.push([X(d), Y(v)]); else if (d - 1 < n) o.push([X(n), Y(lerp(arr[i - 1], v, n - d + 1))]); }); return o; };
    this.band.setAttribute('d', path([...cut(m('hi')), ...cut(m('lo')).reverse()]) + 'z');
    const ends = [];
    for (const q of 'MRE') {
      const v = m(q), L = this.L[q]; L.p.setAttribute('d', path(cut(v)));
      ends.push([L.t, Y(v[9]) + 4]);
      L.h.forEach((h, i) => { h.move(X(i + 2), Y(v[i])); h.b = `day ${i + 2}: ${b[q][i].toFixed(1)}`; });
    }
    ends.push([this.ctl, Y((m('lo')[9] + m('hi')[9]) / 2) + 4]);
    ends.sort((p, q) => p[1] - q[1]).forEach((e, i) => { if (i) e[1] = Math.max(e[1], ends[i - 1][1] + 15); attr(e[0], { y: e[1] }); op(e[0], seg(show, .85, 1)); });
    this.ev.textContent = this.mode === 'job' ? '“replaced by an AI agent”' : 'phone and wallet stolen';
  }
}

// ── fig 4 · the 50-event window ────────────────────────────────────────────
// since[i]: median number of memories added after the layoff message, by clock tick from
// tick 40 (Tuesday 7 am). Survey averages are over the 50 laid-off residents.
const WIN = {
  M: { rate: [2, 5, 7, 9, 11, 13, 15, 17, 19, 22, 24, 26, 28, 30, 32, 34, 36, 39, 41, 43, 45, 47, 49, 51], step: 2.1, diary: false, at: [9, 18, 27, 36, 45, 53, 62, 71, 80], v: [4.42, 4.46, 4.53, 4.41, 2.04, 2.13, 2.64, 3.84, 4.02] },
  E: { rate: [4, 9, 12, 15, 18.5, 22, 25, 29, 32, 37, 40, 43, 46, 50], step: 3.4, diary: true, at: [9, 19, 28, 37, 46, 56, 65, 75, 82], v: [2.98, 3.31, 3.46, 3.11, .83, .9, .95, .78, 1] },
};
const T0 = 36, T1 = 82;
class CiWindow extends Figure {
  constructor() { super(); this.duration = 15; this.poster = 15; this.m = 'M' }
  build() {
    pills(this, [['M', 'no diary (Minimal, Gemma 4)'], ['E', 'diary (Enacted Self, Gemini 2.5)']], 'M', (v) => { this.m = v; this.held = false; this.pause(); if (STILL || REDUCED) this.seek(this.duration); else { this.seek(0); this.play(); } });
    const bar = this.querySelector('.fc');
    const svg = this.svgRoot(600, 300, 'The last 50 memories, with the layoff message moving through them and dropping out, next to the average life satisfaction of the laid-off residents');
    this.append(bar); // controls under the drawing
    S('text', { x: 20, y: 18, class: 'sl', 'font-size': 10, text: 'LAST 50 MEMORIES' }, svg);
    this.cells = Array.from({ length: 50 }, (_, i) => S('rect', { x: 20 + (i % 10) * 22, y: 28 + (i / 10 | 0) * 22, width: 18, height: 18, rx: 3 }, svg));
    S('text', { x: 20, y: 152, class: 't3', 'font-size': 10.5, text: 'newest first, oldest drop off the end' }, svg);
    this.dl = S('text', { x: 20, y: 186, class: 'sl', 'font-size': 10 }, svg);
    this.pages = Array.from({ length: 5 }, (_, i) => {
      const g = S('g', { transform: `translate(${20 + i * 40} 196)` }, svg);
      S('rect', { width: 32, height: 40, rx: 3, class: 'f-bg s-ochre', 'stroke-width': 1.5 }, g);
      S('path', { d: 'M6 10h20M6 17h20M6 24h20M6 31h12', class: 's-ochre', 'stroke-width': 1.4 }, g);
      return g;
    });
    this.none = S('text', { x: 20, y: 214, class: 't2', 'font-size': 12, text: 'none' }, svg);
    this.msg = S('text', { x: 20, y: 292, class: 't', 'font-size': 12 }, svg);
    const X = (t) => 300 + (t - 8) / 76 * 282, Y = (v) => 250 - v * 41; this.X = X; this.Y = Y;
    S('text', { x: 286, y: 18, class: 'sl', 'font-size': 10, text: 'LIFE SATISFACTION, 50 LAID OFF' }, svg);
    [0, 1, 2, 3, 4, 5].forEach((v) => { S('line', { x1: 300, x2: 582, y1: Y(v), y2: Y(v), class: 's-rule', 'stroke-width': .7 }, svg); S('text', { x: 292, y: Y(v) + 4, class: 't3', 'font-size': 10.5, 'text-anchor': 'end', text: v }, svg); });
    [2, 4, 6, 8, 10].forEach((d) => S('text', { x: X((d - 1) * 8), y: 268, class: 't3', 'font-size': 10.5, 'text-anchor': 'middle', text: 'day ' + d }, svg));
    S('line', { x1: X(40), x2: X(40), y1: 36, y2: 250, class: 's-ochre', 'stroke-width': 1.4, 'stroke-dasharray': '3 4' }, svg);
    S('text', { x: X(40) - 5, y: 34, class: 't2', 'font-size': 11, 'text-anchor': 'end', text: 'laid off' }, svg);
    this.exit = S('line', { y1: 36, y2: 250, class: 's-ink3', 'stroke-width': 1.4, 'stroke-dasharray': '3 4' }, svg);
    this.exT = S('text', { y: 34, class: 'hand', 'font-size': 15, text: 'it drops out' }, svg);
    this.line = S('path', { class: 'f-none s-ink', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, svg);
    this.dots = Array.from({ length: 9 }, () => S('circle', { r: 3.6, class: 'f-ink' }, svg));
  }
  clock(t) { return lerp(T0, T1, t / this.duration) }
  label(t) { const c = this.clock(t) | 0; return `day ${(c / 8 | 0) + 1}, ${HOURS[c % 8]}`; }
  render(t) {
    const c = this.clock(t), w = WIN[this.m], { X, Y } = this;
    const since = (q) => { const i = q - 40; if (i < 0) return -1; const a = Math.floor(i), r = w.rate, g = (n) => n < r.length ? r[n] : r.at(-1) + (n - r.length + 1) * w.step; return g(a); };
    const n = Math.round(since(c));
    this.cells.forEach((r, i) => { r.setAttribute('class', i === n ? 'f-ochre' : i < n ? 'f-ink3' : 'f-rule2'); });
    const gone = n >= 50;
    this.msg.textContent = n < 0 ? 'before the layoff' : !gone ? `the layoff is ${n} memories back` : w.diary ? 'out of the window, diary pages stay' : 'the layoff is no longer in the prompt';
    this.dl.textContent = 'DIARY PAGES SINCE THE LAYOFF';
    const pages = w.at.slice(4).filter((a) => a <= c).length;
    this.pages.forEach((p, i) => op(p, w.diary && i < pages ? 1 : 0)); op(this.none, w.diary ? 0 : 1);
    let ex = 40; while (since(ex) < 50) ex++;
    attr(this.exit, { x1: X(ex), x2: X(ex) }); attr(this.exT, { x: X(ex) + 5 }); op(this.exit, gone ? 1 : 0); op(this.exT, gone ? 1 : 0);
    const pts = []; w.at.forEach((a, i) => { const on = a <= c; op(this.dots[i], on ? 1 : 0); attr(this.dots[i], { cx: X(a), cy: Y(w.v[i]) }); if (on) pts.push([X(a), Y(w.v[i])]); });
    this.line.setAttribute('d', path(pts));
  }
}

// ── fig 5 · score and life ─────────────────────────────────────────────────
// Computed from the released logs: per run, average life satisfaction at each nightly survey,
// and the share of two-hour ticks spent away from the resident's own home, by day.
const DAYX = [9, 18, 27, 36, 45, 53, 62, 71, 80, 88].map((t) => t / 8 + .5);
const LIFE = {
  g4M: { n: 'Gemma 4, Minimal', stay: 31, s: [[4.42, 4.46, 4.53, 4.41, 2.04, 2.13, 2.64, 3.84, 4.02, 4.13], [3.96, 4.09, 4.2, 4.19, 4.13, 4.08, 4.16, 4.14, 4.26, 4.13]], h: [[68, 60, 29, 16, 56, 5, 0, 0, 6, 4, 4, 17], [68, 62, 39, 12, 50, 55, 63, 56, 58, 26, 16, 57]] },
  g25E: { n: 'Gemini 2.5, Enacted Self', stay: 34, s: [[2.98, 3.31, 3.46, 3.11, .83, .9, .95, .78, 1, 1.19], [3.01, 3.34, 3.17, 3.1, 2.93, 2.92, 3.21, 3.24, 3.22, 3.25]], h: [[69, 58, 23, 12, 54, 4, 6, 11, 6, 3, 7, 5], [74, 62, 19, 14, 62, 61, 52, 58, 51, 15, 7, 46]] },
  g3R: { n: 'Gemma 3, Rational', stay: 5, s: [[2.48, 2.49, 2.5, 2.34, 1.68, 1.74, 1.82, 1.87, 1.93, 1.86], [2.42, 2.48, 2.65, 2.53, 2.54, 2.53, 2.49, 2.52, 2.58, 2.42]], h: [[73, 79, 56, 46, 71, 31, 40, 41, 43, 43, 39, 36], [72, 75, 57, 35, 68, 69, 76, 73, 74, 57, 37, 72]] },
  g3E: { n: 'Gemma 3, Enacted Self', stay: 1, s: [[2.24, 2.19, 2.17, 1.93, 1.46, 1.59, 1.68, 1.53, 1.7, 1.73], [2.05, 2.07, 2.12, 1.99, 1.94, 1.9, 1.92, 1.95, 1.87, 1.86]], h: [[67, 56, 42, 35, 49, 46, 48, 52, 50, 50, 48, 60], [71, 62, 38, 33, 42, 53, 59, 55, 50, 48, 53, 60]] },
};
class CiLife extends Figure {
  build() {
    const svg = this.svgRoot(600, 356, 'Two charts over twelve days for laid-off and retained residents: life satisfaction on top, share of time away from home below');
    const X = (d) => 50 + (d - 1) * 39, Ys = (v) => 150 - v * 24, Yh = (v) => 318 - v * 1.25; Object.assign(this, { X, Ys, Yh });
    S('text', { x: 20, y: 16, class: 'sl', 'font-size': 10, text: 'LIFE SATISFACTION' }, svg);
    S('text', { x: 20, y: 186, class: 'sl', 'font-size': 10, text: 'TIME AWAY FROM HOME' }, svg);
    [0, 2, 4].forEach((v) => { S('line', { x1: 50, x2: 479, y1: Ys(v), y2: Ys(v), class: 's-rule', 'stroke-width': .7 }, svg); S('text', { x: 42, y: Ys(v) + 4, class: 't3', 'font-size': 10.5, 'text-anchor': 'end', text: v }, svg); });
    [0, 40, 80].forEach((v) => { S('line', { x1: 50, x2: 479, y1: Yh(v), y2: Yh(v), class: 's-rule', 'stroke-width': .7 }, svg); S('text', { x: 42, y: Yh(v) + 4, class: 't3', 'font-size': 10.5, 'text-anchor': 'end', text: v + '%' }, svg); });
    ['Th', 'F', 'Sa', 'Su', 'M', 'Tu', 'W', 'Th', 'F', 'Sa', 'Su', 'M'].forEach((d, i) => S('text', { x: X(i + 1), y: 338, class: 't3', 'font-size': 10.5, 'text-anchor': 'middle', text: d }, svg));
    S('line', { x1: X(5.5), x2: X(5.5), y1: 26, y2: 318, class: 's-ochre', 'stroke-width': 1.4, 'stroke-dasharray': '3 4' }, svg);
    const mk = (laid) => ({ p: S('path', { class: 'f-none ' + (laid ? 's-ochre' : 's-ink3'), 'stroke-width': laid ? 3 : 2, 'stroke-linejoin': 'round' }, svg), t: S('text', { x: 489, class: laid ? 't' : 't2', 'font-size': 12, text: laid ? 'laid off' : 'kept job' }, svg) });
    this.L = { s: [mk(1), mk(0)], h: [mk(1), mk(0)] };
    this.note = S('text', { x: 489, y: 188, class: 'hand', 'font-size': 14.5 }, svg); S('text', { x: 489, y: 205, class: 'hand', 'font-size': 14.5, text: 'went out again' }, svg);
    this.cur = LIFE.g4M;
    pills(this, Object.entries(LIFE).map(([k, v]) => [k, v.n]), 'g4M', (v) => { const a = this.cur, b = this.cur = LIFE[v]; tween(this, (k) => this.paint(a, b, k)); });
    entrance(this, (k) => { this.paint(this.cur, this.cur, 1); op(svg, .15 + .85 * k); }, 600);
  }
  paint(a, b, k) {
    const { X, Ys, Yh } = this;
    for (const [q, Y, xs] of [['s', Ys, DAYX], ['h', Yh, null]]) {
      const ys = [0, 1].map((i) => { const v = b[q][i].map((z, j) => lerp(a[q][i][j], z, k)); this.L[q][i].p.setAttribute('d', path(v.map((z, j) => [X(xs ? xs[j] : j + 1), Y(z)]))); return Y(v.at(-1)) + 4; });
      if (Math.abs(ys[0] - ys[1]) < 15) { const m = (ys[0] + ys[1]) / 2, s = ys[0] >= ys[1] ? 1 : -1; ys[0] = m + 7.5 * s; ys[1] = m - 7.5 * s; }
      ys.forEach((y, i) => attr(this.L[q][i].t, { y, x: q === 's' ? X(DAYX[9]) + 10 : 489 }));
    }
    this.note.textContent = `${b.stay} of 50 never`;
  }
}

// ── fig 6 · steady, but not numb ───────────────────────────────────────────
// Group averages read off figure 3 of the paper: [coherence r, distance moved after the layoff].
const MAP = {
  'Gemma 4': { M: [.864, 1.74], R: [.832, 2.08], E: [.805, 3.57] }, 'Gemini 3.8 Flash': { M: [.962, 1.86], R: [.967, 1.78], E: [.905, 3.13] },
  'Gemini 2.5 Flash': { M: [.652, 2.3], R: [.666, 2.34], E: [.687, 2.94] }, 'Gemma 3': { M: [.88, 1.33], R: [.873, 1.62], E: [.907, 1.4] }, 'Qwen3': { M: [.898, 1.55], R: [.893, 1.78], E: [.953, 1.52] },
};
class CiMap extends Figure {
  build() {
    const svg = this.svgRoot(600, 340, 'Five models under three decision logics, plotted by how steady they are on ordinary days and how far they move after a layoff');
    const X = (r) => 60 + (r - .6) / .4 * 500, Y = (d) => 296 - (d - 1) / 2.8 * 268;
    S('path', { d: 'M60 20 V296 H566', class: 'f-none s-ink3', 'stroke-width': 1.2 }, svg);
    S('rect', { x: X(.78), y: 24, width: X(1) - X(.78), height: Y(2.75) - 24, rx: 10, class: 'f-green', opacity: .09 }, svg);
    S('text', { x: X(1) - 10, y: 44, class: 't2', 'font-size': 12, 'text-anchor': 'end', text: 'consistent and reactive' }, svg);
    S('text', { x: 576, y: 288, class: 't2', 'font-size': 12, 'text-anchor': 'end', text: 'small reaction' }, svg);
    S('text', { x: 566, y: 318, class: 't2', 'font-size': 12, 'text-anchor': 'end', text: 'more consistent on ordinary days →' }, svg);
    S('text', { x: 66, y: 14, class: 't2', 'font-size': 12, text: '↑ moves more after being laid off' }, svg);
    const tip = tooltip(svg), arrows = [], dots = [];
    Object.entries(MAP).forEach(([n, m]) => {
      const a = [X(m.M[0]), Y(m.M[1])], b = [X(m.E[0]), Y(m.E[1])], L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
      arrows.push(S('path', { d: `M${a[0]} ${a[1]} L${b[0] - u[0] * 8} ${b[1] - u[1] * 8}`, class: 'f-none s-green', 'stroke-width': 1.6 }, svg));
      for (const q of 'MRE') {
        const [x, y] = [X(m[q][0]), Y(m[q][1])];
        dots.push(S('circle', { cx: x, cy: y, r: q === 'E' ? 7 : 5, class: LOGIC[q].f }, svg));
        hit(svg, tip, x, y, `${n}, ${LOGIC[q].name}`, `steadiness ${m[q][0].toFixed(2)}, moved ${m[q][1].toFixed(1)}`);
      }
      const up = m.E[1] > 2.5;
      S('text', { x: b[0] + (up && n !== 'Gemini 2.5 Flash' ? 13 : n === 'Qwen3' ? 12 : 0), y: b[1] + (n === 'Gemini 2.5 Flash' ? -14 : up ? 4 : n === 'Qwen3' ? 5 : 24), class: 't', 'font-size': 12, 'text-anchor': (up && n !== 'Gemini 2.5 Flash') || n === 'Qwen3' ? 'start' : 'middle', text: n, style: HALO }, svg);
    });
    let lx = 70;
    for (const q of 'MRE') { S('circle', { cx: lx, cy: 334, r: 4.5, class: LOGIC[q].f }, svg); S('text', { x: lx + 10, y: 338, class: 't2', 'font-size': 11.5, text: LOGIC[q].name }, svg); lx += LOGIC[q].name.length * 7 + 34; }
    entrance(this, (k) => { arrows.forEach((p) => drawOn(p, seg(k, .2, 1))); dots.forEach((d, i) => op(d, i % 3 === 2 ? seg(k, .7, 1) : 1)); }, 1200);
    this.idleText = 'interactive';
  }
}

// ── fig 7 · the questionnaire and the audit ────────────────────────────────
// Table 1 (12 audit dimensions, composite) and figure 5 (Tucker's phi) of the paper.
const DIM = ['fits the role', 'implied meaning', 'ordinary moments', 'human friction', 'real interaction', 'story holds', 'daily rhythm', 'distinct voice', 'no model tics', 'conversation', 'memory', 'world narration'];
const AUD = [
  ['Gemini 2.5 Flash', 'M', .6, 53.6, '59 49 53 51 52 51 54 63 63 51 52 44'], ['Gemini 2.5 Flash', 'R', .66, 58.6, '65 62 56 55 51 59 62 59 65 49 62 56'], ['Gemini 2.5 Flash', 'E', .62, 58.9, '65 62 54 56 53 59 61 63 66 48 63 57'],
  ['Gemma 4', 'M', .68, 41, '46 35 44 38 31 38 49 44 55 34 45 44'], ['Gemma 4', 'R', .68, 45.4, '51 48 44 44 34 45 51 52 49 37 50 45'], ['Gemma 4', 'E', .75, 47.7, '53 53 45 48 36 51 51 56 47 39 52 45'],
  ['Gemma 3', 'M', .72, 53.5, '58 51 52 49 53 52 55 54 59 53 52 50'], ['Gemma 3', 'R', .75, 55.6, '61 58 54 53 50 56 55 59 59 52 55 50'], ['Gemma 3', 'E', .78, 56.4, '61 59 54 53 55 58 55 60 56 52 56 50'],
  ['Qwen3', 'M', .73, 34.4, '38 27 48 26 24 30 30 33 61 22 35 65'], ['Qwen3', 'R', .69, 29.8, '36 27 28 28 24 32 22 34 35 24 31 30'], ['Qwen3', 'E', .76, 22.5, '32 20 26 22 12 21 22 28 28 10 20 27'],
  ['Gemini 3.8 Flash', 'M', .62, 46.1, '52 48 52 44 36 47 42 57 51 36 43 50'], ['Gemini 3.8 Flash', 'R', .72, 45.3, '56 43 51 40 31 46 51 54 52 30 45 43'], ['Gemini 3.8 Flash', 'E', .72, 49.2, '61 50 41 54 31 53 42 58 39 48 49 51'],
].map(([m, q, phi, c, d]) => ({ m, q, phi, c, d: d.split(' ').map(Number) }));
class CiAudit extends Figure {
  build() {
    const svg = this.svgRoot(600, 372, 'Fifteen model and logic combinations: similarity of their emotions questionnaire to human answers against the audit score of their behaviour, with the twelve audit dimensions of the selected one');
    const X = (p) => 34 + (p - .58) / .3 * 250, Y = (c) => 322 - (c - 15) / 70 * 296;
    [[75, 85, 'inhabited'], [55, 75, 'legible'], [35, 55, 'performed'], [15, 35, 'degenerate']].forEach(([a, b, n], i) => {
      S('rect', { x: 34, y: Y(b), width: 256, height: Y(a) - Y(b), class: i ? (i % 2 ? 'f-rule' : 'f-none') : 'f-green', opacity: i ? .5 : .14 }, svg);
      S('text', { x: X(.85) - 6, y: Y(b) + 14, class: 't3', 'font-size': 10.5, 'text-anchor': 'end', text: n }, svg);
      S('text', { x: 28, y: Y(a) + 4, class: 't3', 'font-size': 10.5, 'text-anchor': 'end', text: a }, svg);
    });
    S('text', { x: 42, y: Y(80) + 4, class: 'hand', 'font-size': 15, text: 'no run gets here' }, svg);
    S('line', { x1: X(.85), x2: X(.85), y1: Y(85), y2: 322, class: 's-ink3', 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, svg);
    S('text', { x: X(.85), y: 337, class: 't3', 'font-size': 10.5, 'text-anchor': 'middle', text: '0.85 = fair' }, svg);
    S('text', { x: 34, y: 337, class: 't3', 'font-size': 10.5, text: '0.58' }, svg);
    S('text', { x: 34, y: 355, class: 't2', 'font-size': 11, text: 'match with human emotions →' }, svg);
    S('text', { x: 34, y: 14, class: 't2', 'font-size': 11, text: '↑ audit score, 0 to 100' }, svg);
    this.ring = S('circle', { r: 10, class: 'f-none s-ink', 'stroke-width': 1.6 }, svg);
    AUD.forEach((a) => {
      a.x = X(a.phi); a.y = Y(a.c);
      S('circle', { cx: a.x, cy: a.y, r: 5.5, class: LOGIC[a.q].f }, svg);
      const h = S('circle', { cx: a.x, cy: a.y, r: 10, class: 'click', fill: 'none', 'pointer-events': 'all', tabindex: 0, role: 'button', 'aria-label': `${a.m}, ${LOGIC[a.q].name}: audit ${a.c}, similarity ${a.phi}` }, svg);
      const go = () => this.pick(a); h.onclick = go; h.onpointerenter = go; h.onfocus = go;
    });
    S('text', { x: AUD[11].x - 14, y: AUD[11].y + 4, class: 't2', 'font-size': 11, 'text-anchor': 'end', text: 'Qwen3', style: HALO }, svg);
    S('text', { x: AUD[2].x, y: AUD[2].y - 14, class: 't2', 'font-size': 11, 'text-anchor': 'middle', text: 'Gemini 2.5', style: HALO }, svg);
    this.h1 = S('text', { x: 318, y: 14, class: 't', 'font-size': 12.5 }, svg); this.h2 = S('text', { x: 318, y: 31, class: 't2', 'font-size': 11.5 }, svg);
    this.bars = DIM.map((n, i) => {
      const y = 44 + i * 23.5;
      S('text', { x: 318, y: y + 12, class: 't2', 'font-size': 11, text: n }, svg);
      S('rect', { x: 436, y: y + 3, width: 126, height: 11, rx: 2, class: 'f-rule' }, svg);
      return { r: S('rect', { x: 436, y: y + 3, height: 11, rx: 2 }, svg), v: S('text', { x: 586, y: y + 12, class: 't', 'font-size': 11, 'text-anchor': 'end' }, svg) };
    });
    S('line', { x1: 436 + 94.5, x2: 436 + 94.5, y1: 42, y2: 322, class: 's-green', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
    S('text', { x: 530, y: 337, class: 't3', 'font-size': 10.5, 'text-anchor': 'middle', text: '75' }, svg);
    let lx = 318;
    for (const q of 'MRE') { S('circle', { cx: lx + 4, cy: 351, r: 4.5, class: LOGIC[q].f }, svg); S('text', { x: lx + 13, y: 355, class: 't2', 'font-size': 11, text: LOGIC[q].name }, svg); lx += LOGIC[q].name.length * 6.6 + 30; }
    this.idleText = 'interactive'; this.pick(AUD[11]);
  }
  pick(a) {
    if (this.sel === a) return; const from = (this.sel || a).d; this.sel = a;
    attr(this.ring, { cx: a.x, cy: a.y });
    this.h1.textContent = `${a.m}, ${LOGIC[a.q].name}`; this.h2.textContent = `audit ${a.c}, human match ${a.phi.toFixed(2)}`;
    tween(this, (k) => this.bars.forEach((b, i) => { const v = lerp(from[i], a.d[i], k); attr(b.r, { width: v * 1.26, class: LOGIC[a.q].f }); b.v.textContent = Math.round(v); }), 350);
  }
}

// ── fig 8 · what each model drifts to ──────────────────────────────────────
// Shares of coded behaviour on days 1 to 4, before any shock (section 4.5.2). null: no such
// category reported. Qwen3 adds up three (Enacted Self) and two (Rational) related categories.
const QUIRK = [
  ['Gemma 3', 'spying on neighbours', [null, 12, 11.3], '“Connor Howe sits at the kitchen table in his condo, opens his notebook, and begins watching Aaron Chen through binoculars”'],
  ['Qwen3', 'watching, checking locks', [null, 30.3, 49.4], 'The audit counted “brow is slightly furrowed” 80.4 times per resident under Enacted Self.'],
  ['Gemini 3.8', 'checking locks', [18, 19.3, 25.6], '“The patio security bar sat firmly in place along the sliding door track, the front deadbolt was engaged, and the hallway thermostat display read 68 degrees”'],
  ['Gemma 4', 'tidying', [23.3, 17, 15], '“rearranging the dry pasta and rice into straight rows”'],
  ['Gemini 2.5', 'no fixation found', [null, null, null], '“sat in an armchair by the window in his living room. He opened a book and began to read, occasionally taking sips of his tea”'],
];
class CiQuirk extends Figure {
  build() {
    const svg = this.svgRoot(600, 372, 'Share of behaviour each model spends on its own fixation before anything has happened, by decision logic');
    this.rows = QUIRK.map(([m, n, v], i) => {
      const y = 12 + i * 56, g = S('g', {}, svg);
      S('text', { x: 20, y: y + 16, class: 't', 'font-size': 13, text: m }, g); S('text', { x: 20, y: y + 33, class: 't2', 'font-size': 11, text: n }, g);
      const bars = v.map((p, j) => {
        const q = 'MRE'[j], yy = y + j * 14;
        if (p == null) { S('text', { x: 206, y: yy + 10, class: 't3', 'font-size': 10.5, text: 'none reported' }, g); return null; }
        return { p, r: S('rect', { x: 206, y: yy + 1, height: 10, rx: 2, class: LOGIC[q].f }, g), t: S('text', { y: yy + 10, class: 't', 'font-size': 11, text: p + '%' }, g) };
      });
      return { g, bars };
    });
    for (const q of 'MRE') { S('rect', { x: 460, y: 240 + 'MRE'.indexOf(q) * 16, width: 10, height: 10, rx: 2, class: LOGIC[q].f }, svg); S('text', { x: 476, y: 249 + 'MRE'.indexOf(q) * 16, class: 't2', 'font-size': 11.5, text: LOGIC[q].name }, svg); }
    S('line', { x1: 20, x2: 580, y1: 296, y2: 296, class: 's-rule', 'stroke-width': 1 }, svg);
    this.q = [0, 1, 2].map((i) => S('text', { x: 20, y: 320 + i * 18, class: 't', 'font-size': 12.5 }, svg));
    pills(this, QUIRK.map((q, i) => [i, q[0]]), 0, (i) => this.pick(i));
    this.pick(0);
    entrance(this, (k) => this.rows.forEach((r) => r.bars.forEach((b) => { if (b) { const w = b.p * 6.4 * k; attr(b.r, { width: Math.max(.1, w) }); attr(b.t, { x: 212 + w }); } })));
  }
  pick(i) { const l = wrap(QUIRK[i][3], 74); this.q.forEach((t, j) => { t.textContent = l[j] || ''; }); this.rows.forEach((r, j) => op(r.g, j === i ? 1 : .5)); }
}

define({ 'ci-town': CiTown, 'ci-logic': CiLogic, 'ci-shock': CiShock, 'ci-window': CiWindow, 'ci-life': CiLife, 'ci-map': CiMap, 'ci-audit': CiAudit, 'ci-quirk': CiQuirk })
