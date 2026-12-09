import { S, attr, op, seg, lerp, clamp, inout, rng, wrap, critter, handArrow, drawOn, entrance, tooltip, hit, Figure, define } from './core.js'

const HALO = 'paint-order:stroke;stroke:var(--panel);stroke-width:4px;stroke-linejoin:round';

// ── fig 1 · the peak moves ─────────────────────────────────────────────────
// Illustrative curves: score against how much structure the harness adds.
const X0 = 70, X1 = 560, Y0 = 250, Y1 = 40;
const OLD = { p: .64, h: .6, w: .2 }, NEW = { p: .3, h: .92, w: .22 };
const score = (c, s) => .08 + (c.h - .08) * Math.exp(-((s - c.p) ** 2) / (2 * c.w ** 2));
const px = (s) => lerp(X0, X1, s), py = (v) => lerp(Y0, Y1, v);
const curve = (c) => 'M' + Array.from({ length: 81 }, (_, i) => i / 80).map((s) => px(s).toFixed(1) + ' ' + py(score(c, s)).toFixed(1)).join(' L');

class UhFit extends Figure {
  constructor() { super(); this.duration = 9; this.poster = 9 }
  build() {
    const svg = this.svgRoot(600, 296, 'Two illustrative curves of agent score against harness structure; the newer model peaks higher and with less structure');
    S('line', { x1: X0, x2: X1, y1: Y0, y2: Y0, class: 's-ink3', 'stroke-width': 1 }, svg);
    S('line', { x1: X0, x2: X0, y1: Y0, y2: Y1 - 10, class: 's-ink3', 'stroke-width': 1 }, svg);
    S('text', { x: X1, y: Y0 + 22, class: 't3', 'font-size': 12, 'text-anchor': 'end', text: 'more structure in the harness →' }, svg);
    S('text', { x: X0, y: Y0 + 22, class: 't3', 'font-size': 12, text: 'none' }, svg);
    S('text', { x: X0 - 10, y: Y1 - 2, class: 't3', 'font-size': 12, 'text-anchor': 'end', text: 'score' }, svg);
    this.vline = S('line', { x1: px(OLD.p), x2: px(OLD.p), y1: Y0, y2: Y1 - 6, class: 's-ink3', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, svg);
    this.vlab = S('text', { x: px(OLD.p) + 8, y: Y1 - 8, class: 't2', 'font-size': 12 }, svg);
    ['a harness tuned', 'for the older model'].forEach((l, i) => S('tspan', { x: px(OLD.p) + 8, dy: i ? 15 : 0, text: l }, this.vlab));
    this.old = S('path', { d: curve(OLD), class: 's-ink3', fill: 'none', 'stroke-width': 2.2 }, svg);
    this.neu = S('path', { d: curve(NEW), class: 's-green', fill: 'none', 'stroke-width': 2.6 }, svg);
    this.oldLab = S('text', { x: px(.86), y: py(score(OLD, .86)) - 10, class: 't2', 'font-size': 12, text: 'older model', style: HALO }, svg);
    this.newLab = S('text', { x: px(.06), y: py(score(NEW, .06)) - 12, class: 't', 'font-size': 12, text: 'newer model', style: HALO + ';fill:var(--green-t)' }, svg);
    this.oldDot = S('circle', { cx: px(OLD.p), cy: py(OLD.h), r: 5, class: 'f-ink2' }, svg);
    this.dot = S('circle', { r: 6, class: 'f-green' }, svg);
    this.dotLab = S('text', { class: 't', 'font-size': 12, style: HALO }, svg);
    this.arrow = S('path', { d: handArrow(px(.6), py(.3), px(.38), py(.62), -.25), class: 's-ink2', fill: 'none', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
    this.arrowLab = S('text', { x: px(.3), y: py(.2), class: 'hand', 'font-size': 17, text: 'take structure out' }, svg);
  }
  label(t) { return t < 3 ? 'older model' : t < 6 ? 'newer model, same harness' : 'less structure' }
  render(t) {
    drawOn(this.old, seg(t, 0, 1.8)); op(this.oldLab, seg(t, 1.2, 1.8));
    op(this.vline, seg(t, 1.8, 2.4)); op(this.vlab, seg(t, 1.8, 2.4)); op(this.oldDot, seg(t, 1.8, 2.4));
    drawOn(this.neu, seg(t, 3, 4.8)); op(this.newLab, seg(t, 4.2, 4.8));
    const s = lerp(OLD.p, NEW.p, inout(seg(t, 6.4, 8.2)));
    attr(this.dot, { cx: px(s), cy: py(score(NEW, s)) }); op(this.dot, seg(t, 4.8, 5.3));
    const end = t >= 8.2;
    attr(this.dotLab, { x: px(s) + 12, y: py(score(NEW, s)) + (end ? -10 : 4) });
    this.dotLab.textContent = end ? 'the new peak' : 'same harness, newer model';
    op(this.dotLab, t < 6.2 ? seg(t, 5, 5.5) : t < 8.2 ? 1 - seg(t, 6.2, 6.5) : seg(t, 8.2, 8.6));
    drawOn(this.arrow, seg(t, 6.2, 7.2)); op(this.arrow, seg(t, 6.2, 6.3)); op(this.arrowLab, seg(t, 6.6, 7.2));
  }
}

// ── fig 2 · when each piece of structure went ──────────────────────────────
const GENS = ['3.7 Sonnet', 'Claude 4', 'Sonnet 4.5', 'Opus 4.5', 'Opus 4.6', 'Opus 5, Fable 5', 'model ≈ Fable 5.1', 'Fable 5.2', 'Opus 5.5'];
// [structure, added (column, -1 = before these), removed (column), why it went]
const LIFE = [
  ['reasoning written out in tags', -1, 8, 'Opus 5.5 always thinks; asking can get a refusal'],
  ['"double-check your work"', -1, 5, 'Opus 5 checks its own work without being told'],
  ["80% of Claude Code's prompt", -1, 5, 'cut for Opus 5 and Fable 5, July 2026'],
  ['"think" tool', 0, 1, 'interleaved thinking from Claude 4 on'],
  ['context resets with a handoff', 2, 3, 'Opus 4.5 largely stopped wrapping up early'],
  ['sprints, evaluator after each one', 3, 4, 'one QA pass at the end with Opus 4.6'],
  ['Prove2Me coordination platform', 6, 7, 'git and a shared Postgres database instead'],
];
class UhHistory extends Figure {
  build() {
    const svg = this.svgRoot(600, 368, 'Lifespans of pieces of harness structure across Claude model generations, from when each was added to the model that made it unnecessary');
    const gx = (i) => 246 + i * 38;
    GENS.forEach((g, i) => {
      S('line', { x1: gx(i), x2: gx(i), y1: 104, y2: 350, class: 's-rule', 'stroke-width': 1 }, svg);
      S('text', { x: gx(i) + 3, y: 96, class: 't3', 'font-size': 11, transform: `rotate(-38 ${gx(i) + 3} 96)`, text: g }, svg);
    });
    S('text', { x: 16, y: 96, class: 'sl', 'font-size': 10, text: 'STRUCTURE' }, svg);
    const tip = tooltip(svg);
    this.rows = LIFE.map(([name, a, b, why], k) => {
      const y = 128 + k * 33;
      S('text', { x: 16, y: y + 4, class: 't2', 'font-size': 11.5, text: name }, svg);
      const x0 = a < 0 ? gx(0) - 26 : gx(a), x1 = gx(b);
      const bar = S('rect', { x: x0, y: y - 4, height: 8, rx: 2, class: 'f-ink3' }, svg);
      if (a < 0) bar.style.fillOpacity = .75;
      const cut = S('path', { d: `M${x1 - 6} ${y - 7} L${x1 + 6} ${y + 7} M${x1 + 6} ${y - 7} L${x1 - 6} ${y + 7}`, class: 's-green', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
      hit(svg, tip, x1, y, `removed for ${GENS[b]}`, why);
      return { bar, cut, x0, x1 };
    });
    S('text', { x: 16, y: 362, class: 't3', 'font-size': 11, text: 'bar: in use  ·  ✕: the model that made it unnecessary (hover for why)' }, svg);
    entrance(this, (k) => this.rows.forEach((r, i) => {
      const e = clamp(k * 1.4 - i * .06);
      attr(r.bar, { width: Math.max(1, (r.x1 - r.x0) * e) }); op(r.cut, seg(e, .9, 1));
    }), 1400);
  }
}

// ── fig 3 · cost per ticket ────────────────────────────────────────────────
const COST = [
  ['re-check the order after refunds', 1.59, 1.95],
  ['a reviewer on every tool call', 1.81, 3.42],
  ['all fact-finding via a subagent', 1.63, 2.52],
  ['"be extra careful on every ticket"', 1.59, 1.77],
];
class UhCost extends Figure {
  build() {
    const svg = this.svgRoot(600, 352, 'Cost per ticket on a support-desk benchmark with and without four harness anti-patterns, and before and after the audit commands');
    const B = (v) => 262 + v / 4 * 290;
    [0, 1, 2, 3].forEach((v) => {
      S('line', { x1: B(v), x2: B(v), y1: 34, y2: 322, class: 's-rule', 'stroke-width': 1 }, svg);
      S('text', { x: B(v), y: 340, class: 't3', 'font-size': 11, 'text-anchor': 'middle', text: v + '¢' }, svg);
    });
    S('rect', { x: 262, y: 8, width: 10, height: 10, rx: 2, class: 'f-ink3' }, svg); S('text', { x: 277, y: 17, class: 't2', 'font-size': 11, text: 'clean harness' }, svg);
    S('rect', { x: 392, y: 8, width: 10, height: 10, rx: 2, class: 'f-ochre' }, svg); S('text', { x: 407, y: 17, class: 't2', 'font-size': 11, text: 'with the pattern' }, svg);
    this.bars = [];
    const row = (y, name, a, ca, b, cb, d) => {
      S('text', { x: 16, y: y + 13, class: 't2', 'font-size': 11.5, text: name }, svg);
      [[a, ca, 0], [b, cb, 14]].forEach(([v, c, dy], j) => {
        const bar = S('rect', { x: B(0), y: y + dy + 3, height: 10, rx: 2, class: c }, svg);
        const val = S('text', { y: y + dy + 12, class: j ? 't' : 't2', 'font-size': 11, style: HALO }, svg);
        this.bars.push({ bar, val, v, txt: v.toFixed(2) + '¢' + (j ? '  ' + d : '') });
      });
    };
    COST.forEach(([n, a, b], i) => row(40 + i * 56, n, a, 'f-ink3', b, 'f-ochre', '+' + Math.round((b / a - 1) * 100) + '%'));
    S('line', { x1: 16, x2: 584, y1: 262, y2: 262, class: 's-rule', 'stroke-width': 1 }, svg);
    row(272, 'eight planted patterns, then audit', 2.23, 'f-ochre', 1.72, 'f-ink3', '−23%');
    S('text', { x: 16, y: 304, class: 't3', 'font-size': 11, text: 'before, then after the audit' }, svg);
    entrance(this, (k) => this.bars.forEach((b) => {
      const w = (B(b.v) - B(0)) * k;
      attr(b.bar, { width: Math.max(1, w) }); attr(b.val, { x: B(0) + w + 6 }); op(b.val, seg(k, .7, 1));
      b.val.textContent = b.txt;
    }));
  }
}

// ── fig 8 · a budget that is too small ─────────────────────────────────────
// 18 shifts x the last 5 tickets of each. Only the totals are published, so the
// resolved tickets are filled shift by shift, not where they really fell.
class UhBudget extends Figure {
  build() {
    const svg = this.svgRoot(600, 236, 'Late-shift tickets resolved with a 6,000-token budget (37 of 90) and a 40,000-token budget (90 of 90)');
    S('text', { x: 186, y: 18, class: 'sl', 'font-size': 10, text: '18 SHIFTS · THE LAST 5 TICKETS OF EACH' }, svg);
    this.cells = [];
    [['6,000-token budget', 37, 32], ['40,000-token budget', 90, 132]].forEach(([name, n, y]) => {
      S('text', { x: 16, y: y + 30, class: 't', 'font-size': 12.5, text: name }, svg);
      const cnt = S('text', { x: 16, y: y + 50, class: 't3', 'font-size': 11.5 }, svg);
      const set = [];
      for (let c = 0; c < 18; c++) for (let r = 0; r < 5; r++) set.push(S('rect', { x: 186 + c * 22, y: y + r * 15, width: 18, height: 12, rx: 2, class: 'f-none s-rule', 'stroke-width': 1 }, svg));
      this.cells.push({ set, n, cnt });
    });
    S('rect', { x: 186, y: 218, width: 12, height: 10, rx: 2, class: 'f-green' }, svg); S('text', { x: 203, y: 227, class: 't2', 'font-size': 11, text: 'resolved' }, svg);
    S('rect', { x: 290, y: 218, width: 12, height: 10, rx: 2, class: 'f-none s-rule', 'stroke-width': 1 }, svg); S('text', { x: 307, y: 227, class: 't2', 'font-size': 11, text: 'stopped with hand-off notes' }, svg);
    entrance(this, (k) => this.cells.forEach(({ set, n, cnt }) => {
      const m = Math.round(n * k);
      set.forEach((r, i) => attr(r, { class: i < m ? 'f-green' : 'f-none s-rule' }));
      cnt.textContent = `${m} of 90 resolved`;
    }), 1600);
  }
}

// ── fig 4 · the prompt that got cut ────────────────────────────────────────────────
// Line widths are random; the share kept (6 of 36 lines) matches "over 80% removed".
class UhPrompt extends Figure {
  constructor() { super(); this.duration = 7.5; this.poster = 7.5 }
  build() {
    const svg = this.svgRoot(600, 300, "Claude Code's system prompt losing over 80% of its lines, and the TodoWrite tool description shrinking from about 9,100 characters to a few lines and a status enum");
    const r = rng(7);
    S('text', { x: 20, y: 22, class: 't', 'font-size': 13, text: "Claude Code's system prompt" }, svg);
    this.pl = Array.from({ length: 36 }, (_, i) => ({ keep: i % 6 === 0, el: S('rect', { x: 20, y: 40 + i * 6.4, width: 60 + r() * 75, height: 3.4, rx: 1.5, class: 'f-ink3' }, svg) }));
    this.pLab = S('text', { x: 168, y: 70, class: 't', 'font-size': 12, style: 'fill:var(--green-t)' }, svg);
    ['over 80% removed,', 'no measurable loss', 'on coding evals'].forEach((l, i) => S('tspan', { x: 168, dy: i ? 16 : 0, text: l }, this.pLab));
    S('line', { x1: 308, x2: 308, y1: 10, y2: 290, class: 's-rule', 'stroke-width': 1 }, svg);
    S('text', { x: 320, y: 22, class: 't', 'font-size': 13, text: 'TodoWrite tool description' }, svg);
    this.tl = Array.from({ length: 30 }, (_, i) => S('rect', { x: 320, y: 40 + i * 6.4, width: 90 + r() * 170, height: 3.4, rx: 1.5, class: 'f-ink3' }, svg));
    this.tLab = S('text', { x: 320, y: 250, class: 't2', 'font-size': 12, text: '≈ 9,100 characters of examples' }, svg);
    this.tLab2 = S('text', { x: 320, y: 266, class: 't2', 'font-size': 12, text: 'and when-to-use lists' }, svg);
    this.after = S('g', {}, svg);
    S('rect', { x: 320, y: 40, width: 210, height: 3.4, rx: 1.5, class: 'f-ink' }, this.after);
    S('rect', { x: 320, y: 46.4, width: 150, height: 3.4, rx: 1.5, class: 'f-ink' }, this.after);
    let x = 320;
    ['pending', 'in_progress', 'completed'].forEach((w) => {
      const wd = w.length * 12 * .6 + 16;
      S('rect', { x, y: 64, width: wd, height: 22, rx: 11, class: 'f-none s-ink3', 'stroke-width': 1.2 }, this.after);
      S('text', { x: x + 8, y: 79, class: 't', 'font-size': 12, text: w }, this.after); x += wd + 6;
    });
    S('text', { x: 320, y: 110, class: 't2', 'font-size': 12, text: 'one rule: only one task' }, this.after);
    S('text', { x: 320, y: 126, class: 't2', 'font-size': 12, text: 'in_progress at a time' }, this.after);
  }
  label(t) { return t < 4 ? 'system prompt, Opus 5 and Fable 5' : 'tool description' }
  render(t) {
    const a = seg(t, .8, 2.4);
    this.pl.forEach((l) => { if (!l.keep) op(l.el, 1 - .88 * a); else attr(l.el, { class: a > .5 ? 'f-ink' : 'f-ink3' }); });
    op(this.pLab, seg(t, 3.2, 3.8));
    const c = seg(t, 4.4, 5.6);
    this.tl.forEach((e, i) => op(e, 1 - seg(c * 1.4 - i / 40, 0, .4)));
    op(this.tLab, 1 - c); op(this.tLab2, 1 - c); op(this.after, seg(t, 5.6, 6.4));
  }
}

// ── fig 5 · the two Fermat runs ────────────────────────────────────────────────────
const FLT = [
  ['wall-clock time', 264, 28.7, '11 days', '28.7 hours'],
  ['output tokens', 6, 2, '≈ 6 billion', '≈ 2 billion'],
  ['proof length', 7, 1, '1×', '1/7 as long'],
];
class UhFlt extends Figure {
  build() {
    const svg = this.svgRoot(600, 300, "Fermat's Last Theorem in Lean: the September run with Prove2Me against the November run with 1,000 agents, git and a shared database");
    S('rect', { x: 20, y: 10, width: 10, height: 10, rx: 2, class: 'f-ink3' }, svg); S('text', { x: 36, y: 19, class: 't2', 'font-size': 11.5, text: 'September: dozens of agents, Prove2Me platform' }, svg);
    S('rect', { x: 20, y: 28, width: 10, height: 10, rx: 2, class: 'f-green' }, svg); S('text', { x: 36, y: 37, class: 't2', 'font-size': 11.5, text: 'November: 1,000 agents, git + one Postgres database' }, svg);
    this.bars = [];
    FLT.forEach(([n, a, b, la, lb], i) => {
      const y = 66 + i * 52, m = Math.max(a, b);
      S('text', { x: 20, y: y + 14, class: 't2', 'font-size': 12, text: n }, svg);
      [[a, la, 'f-ink3', 0], [b, lb, 'f-green', 15]].forEach(([v, l, c, dy]) => {
        this.bars.push({ v: v / m, l, bar: S('rect', { x: 160, y: y + dy, height: 11, rx: 2, class: c }, svg), val: S('text', { y: y + dy + 10, class: 't', 'font-size': 11.5, text: l }, svg) });
      });
    });
    S('text', { x: 20, y: 236, class: 't2', 'font-size': 12, text: 'tables the lead agent made in its first 10 minutes:' }, svg);
    let x = 20;
    ['announce', 'assign', 'notes', 'subtasks', 'landed'].forEach((w) => {
      const wd = w.length * 12 * .6 + 16;
      S('rect', { x, y: 246, width: wd, height: 22, rx: 4, class: 'f-none s-ink3', 'stroke-width': 1.2 }, svg);
      S('text', { x: x + 8, y: 261, class: 't', 'font-size': 12, text: w }, svg); x += wd + 6;
    });
    S('text', { x: x + 8, y: 261, class: 't3', 'font-size': 11.5, text: '36,612 writes, 311,734 reads' }, svg);
    S('text', { x: 20, y: 292, class: 't3', 'font-size': 11, text: 'the November run started from 47 lemmas proved in September' }, svg);
    entrance(this, (k) => this.bars.forEach((b) => { const w = Math.max(2, 330 * b.v * k); attr(b.bar, { width: w }); attr(b.val, { x: 160 + w + 8 }); op(b.val, seg(k, .6, 1)); }));
  }
}

// ── fig 6 · a mandatory specialist ─────────────────────────────────────────────────
// The number of lookups is illustrative; the costs per ticket are Martin's.
const CL = 70, SP = 300, DB = 520;
const TEAM = [
  [[.4, 1.2, CL, SP, 0], [1.4, 2.1, SP, DB, 0], [2.1, 2.8, DB, SP, 0], [2.9, 3.6, SP, DB, 0], [3.6, 4.3, DB, SP, 0], [4.5, 5.3, SP, CL, 0], [5.7, 6.7, CL, DB, 1], [6.7, 7.7, DB, CL, 1]],
  [[.4, 1.4, CL, DB, 0], [1.4, 2.4, DB, CL, 0]],
];
class UhTeam extends Figure {
  constructor() { super(); this.duration = 9; this.poster = 9 }
  build() {
    const svg = this.svgRoot(600, 300, 'A required specialist sub-agent looks the order up, then the main agent looks it up again; with the specialist optional, the main agent looks it up once');
    this.lanes = [[100, 'fact-finding must go to a specialist', '2.52¢ per ticket'], [236, 'specialist offered, Claude decides', '1.63¢ per ticket']].map(([y, name, cost], li) => {
      S('text', { x: 20, y: y - 62, class: 'sl', 'font-size': 10, text: name.toUpperCase() }, svg);
      S('line', { x1: CL, x2: DB, y1: y, y2: y, class: 's-rule', 'stroke-width': 1.5 }, svg);
      const c = S('g', { transform: `translate(${CL - 16} ${y - 14})` }, svg); critter(c, 3, 'f-green');
      S('text', { x: CL, y: y + 32, class: 't2', 'font-size': 11.5, 'text-anchor': 'middle', text: 'Claude' }, svg);
      if (!li) S('path', { d: `M${CL + 20} ${y - 14} L${CL + 20} ${y - 26} L${DB - 6} ${y - 26} L${DB - 6} ${y - 14}`, class: 's-rule', fill: 'none', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, svg);
      if (!li) { const s2 = S('g', { transform: `translate(${SP - 16} ${y - 14})` }, svg); critter(s2, 3, 'f-ink3'); S('text', { x: SP, y: y + 32, class: 't2', 'font-size': 11.5, 'text-anchor': 'middle', text: 'specialist' }, svg); }
      S('rect', { x: DB - 6, y: y - 16, width: 64, height: 32, rx: 4, class: 'f-panel s-ink3', 'stroke-width': 1.2 }, svg);
      S('text', { x: DB + 26, y: y + 5, class: 't', 'font-size': 12, 'text-anchor': 'middle', text: 'orders' }, svg);
      const dots = TEAM[li].map(([, , , , dup]) => S('circle', { r: 5, class: dup ? 'f-ochre' : 'f-ink2' }, svg));
      const done = S('text', { x: 580, y: y + 40, class: 't', 'font-size': 12, 'text-anchor': 'end', text: cost }, svg);
      return { y, dots, done };
    });
    this.again = S('text', { x: 330, y: 58, class: 'hand', 'font-size': 17, text: 'looks it up again', style: HALO }, svg);
  }
  label(t) { return t < 5.5 ? 'the specialist works' : 'the lead checks for itself' }
  render(t) {
    this.lanes.forEach((ln, li) => {
      TEAM[li].forEach(([a, b, x0, x1, dup], i) => {
        const k = seg(t, a, b), d = ln.dots[i];
        attr(d, { cx: lerp(x0, x1, inout(k)), cy: dup ? ln.y - 26 : ln.y });
        op(d, t > a && t < b ? 1 : 0);
      });
      const end = TEAM[li].at(-1)[1];
      op(ln.done, seg(t, end + .2, end + .7));
    });
    op(this.again, seg(t, 5.8, 6.4));
  }
}

// ── fig 7 · three kinds of limit ───────────────────────────────────────────────────
const LIM = [
  ['hidden limit', .62, null, 'cut off mid-task'],
  ['shown, too small', .4, .47, 'wraps up early with notes'],
  ['shown, sized to fit', 1, 1.08, 'finishes'],
];
class UhLimits extends Figure {
  constructor() { super(); this.duration = 7; this.poster = 7 }
  build() {
    const svg = this.svgRoot(600, 262, 'Three runs against a token or time limit: a hidden limit cuts the work off, a visible limit that is too small makes Claude wrap up early, a visible limit sized to the work lets it finish');
    const X = (f) => 190 + f * 340;
    S('text', { x: X(0), y: 20, class: 'sl', 'font-size': 10, text: 'WORK THE TASK NEEDS' }, svg);
    this.rows = LIM.map(([n, stop, lim, out], i) => {
      const y = 50 + i * 72;
      S('text', { x: 20, y: y + 13, class: 't', 'font-size': 12.5, text: n }, svg);
      S('rect', { x: X(0), y, width: X(1) - X(0), height: 18, rx: 3, class: 'f-none s-rule', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }, svg);
      const bar = S('rect', { x: X(0), y, height: 18, rx: 3, class: 'f-green' }, svg);
      const note = lim && lim < 1 ? S('rect', { x: X(stop) + 2, y, width: X(lim) - X(stop) - 2, height: 18, rx: 3, class: 'f-ochre' }, svg) : null;
      const l = lim ?? stop;
      const line = S('line', { x1: X(l), x2: X(l), y1: y - 8, y2: y + 26, class: lim ? 's-ink' : 's-ochre', 'stroke-width': 2.2 }, svg);
      const lt = S('text', { x: X(l), y: y - 12, class: 't3', 'font-size': 11, 'text-anchor': 'middle', text: 'limit' }, svg);
      const res = S('text', { x: X(0), y: y + 42, class: 't2', 'font-size': 12, text: out }, svg);
      return { stop, lim, bar, note, line, lt, res, X };
    });
  }
  render(t) {
    this.rows.forEach((r) => {
      const T = .5 + 5 * r.stop, k = seg(t, .5, T) * r.stop;
      attr(r.bar, { width: Math.max(1, r.X(k) - r.X(0)) });
      if (r.note) op(r.note, seg(t, T, T + .4));
      const vis = r.lim ? seg(t, 0, .4) : seg(t, T, T + .2);
      op(r.line, vis); op(r.lt, vis); op(r.res, seg(t, T + .3, T + .7));
    });
  }
}

// ── fig 9 · remove, keep, add ──────────────────────────────────────────────────────
const KEEP = [
  ['remove', '✕', ['"double-check your work"', 'a reviewer after every step', 'scripted reasoning in tags', 'fixed step lists and old rules', 'overlapping narrow tools', 'mandatory sub-agents', 'IMPORTANT, MUST, CRITICAL', 'budgets too small for the task']],
  ['keep', '●', ['one final check against clear completion criteria', 'a cap on retries', 'narrow tools that enforce a boundary', 'hard limits as backstops', 'required approvals']],
  ['add', '+', ['real time and token limits the model can see', 'the effort parameter', '"don\'t stop while you owe work" at low effort', 'a tool to report problems on unattended runs']],
];
class UhKeep extends Figure {
  build() {
    const cols = KEEP.map(([h, m, items]) => ({ h, m, items: items.map((s) => wrap(s, 22)) }));
    const H = Math.max(...cols.map((c) => c.items.reduce((a, l) => a + l.length * 15 + 9, 0))) + 52;
    const svg = this.svgRoot(600, H, 'What the guidance removes from a harness, what it keeps and what it adds');
    this.items = [];
    cols.forEach((c, i) => {
      const x = 16 + i * 196;
      S('text', { x, y: 18, class: 'sl', 'font-size': 10.5, text: c.h.toUpperCase(), style: i === 2 ? 'fill:var(--green-t)' : '' }, svg);
      S('line', { x1: x, x2: x + 180, y1: 27, y2: 27, class: i === 2 ? 's-green' : 's-rule', 'stroke-width': 1.2 }, svg);
      let y = 48;
      c.items.forEach((lines) => {
        const g = S('g', {}, svg);
        S('text', { x, y, class: i === 0 ? 't3' : 't', 'font-size': 12, text: c.m, style: i === 2 ? 'fill:var(--green-t)' : i === 0 ? 'fill:var(--ochre-t)' : '' }, g);
        lines.forEach((l, j) => S('text', { x: x + 16, y: y + j * 15, class: i === 0 ? 't2' : 't', 'font-size': 12, text: l }, g));
        this.items.push({ g, d: this.items.length });
        y += lines.length * 15 + 9;
      });
    });
    const n = this.items.length;
    entrance(this, (k) => this.items.forEach((it) => op(it.g, seg(k * 1.6 - it.d / n * .6, 0, .4))), 1300);
  }
}

define({ 'uh-prompt': UhPrompt, 'uh-flt': UhFlt, 'uh-team': UhTeam, 'uh-limits': UhLimits, 'uh-keep': UhKeep, 'uh-fit': UhFit, 'uh-history': UhHistory, 'uh-cost': UhCost, 'uh-budget': UhBudget })
