// Figures for "How biscuit tokens work".
// Figs 1 to 3 run real cryptography in the browser through Web Crypto: HMAC-SHA256 for the JWT
// and the macaroon chain, Ed25519 for the biscuit chain. Keys are generated fresh on every page load.
// Fig 4 is a small Datalog evaluator for the subset the post uses: facts, checks and allow policies.
import { S, H, attr, STILL, Figure, define, pills } from './core.js';

const txt = (p, x, y, text, cls = 't2', size = 12, extra = {}) => S('text', { x, y, class: cls, 'font-size': size, text, ...extra }, p);
const box = (p, x, y, w, h, cls = 'f-panel s-rule', extra = {}) => S('rect', { x, y, width: w, height: h, rx: 7, class: cls, 'stroke-width': 1.2, ...extra }, p);
const enc = (s) => new TextEncoder().encode(s);
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hex = (b, n = 8) => [...new Uint8Array(b)].slice(0, n / 2).map((x) => x.toString(16).padStart(2, '0')).join('');
const b64u = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const subtle = globalThis.crypto && crypto.subtle;
const hmacKey = (raw) => subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
const hmac = async (key, msg) => new Uint8Array(await subtle.sign('HMAC', await hmacKey(key), msg));
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const OK = 'f-green', BAD = 'f-ochre';
function mark(p, x, y, ok, size = 13) { return txt(p, x, y, ok ? '✓' : '✗', ok ? OK : BAD, size, { 'font-weight': 700 }); }
function noCrypto(fig, svg, what) { txt(svg, 20, 60, `This browser has no ${what} in Web Crypto, so this figure can't run here.`, 't2', 12); fig.idleText = 'unsupported'; }

// ── fig 1 · a JWT can't be narrowed by its holder ───────────────────────────
const SECRET = enc('issuer-only-secret-7f3a9c');
const JWT_HEAD = { alg: 'HS256', typ: 'JWT' };
const JWT_VIEWS = [
  ['as issued', { sub: 'alice', scope: 'photos:read photos:write', exp: 1796256000 }, 'The issuer signed this exact header and payload.'],
  ['drop write', { sub: 'alice', scope: 'photos:read', exp: 1796256000 }, 'Alice only removed a right, but the bytes changed, so the signature no longer fits.'],
  ['add admin', { sub: 'alice', scope: 'photos:read photos:write admin', exp: 1796256000 }, 'Adding a right fails the same way. Good, but narrowing fails too.'],
];
class BsJwt extends Figure {
  build() {
    const svg = this.svgRoot(600, 300, 'A JSON web token signed with HMAC-SHA256. Editing its payload, even to remove a right, makes the signature check fail');
    if (!subtle) return noCrypto(this, svg, 'HMAC');
    txt(svg, 20, 26, 'THE TOKEN ALICE HOLDS  (header . payload . signature)', 'sl', 11);
    this.rows = ['header', 'payload', 'signature'].map((l, i) => {
      txt(svg, 20, 52 + i * 20, l, 't3', 11);
      return txt(svg, 100, 52 + i * 20, '', i === 2 ? 'ts' : 't', 11.5);
    });
    txt(svg, 20, 128, 'PAYLOAD, DECODED', 'sl', 11);
    this.json = txt(svg, 20, 150, '', 't', 12.5);
    txt(svg, 20, 186, 'THE SERVER CHECKS IT', 'sl', 11);
    this.re = txt(svg, 20, 208, '', 't2', 11.5); this.re2 = txt(svg, 20, 226, '', 't2', 11.5);
    this.res = txt(svg, 20, 254, '', 't', 13);
    this.note = txt(svg, 20, 278, '', 't3', 11);
    this.v = 0;
    pills(this, JWT_VIEWS.map((v, i) => [i, v[0]]), 0, (i) => { this.v = i; this.paint(); });
    this.ready = (async () => {
      const head = b64u(enc(JSON.stringify(JWT_HEAD))), pay = b64u(enc(JSON.stringify(JWT_VIEWS[0][1])));
      this.sig = await hmac(SECRET, enc(head + '.' + pay));   // signed once, by the issuer
    })().then(() => this.paint());
  }
  async paint() {
    const [, body, note] = JWT_VIEWS[this.v];
    const head = b64u(enc(JSON.stringify(JWT_HEAD))), pay = b64u(enc(JSON.stringify(body)));
    this.rows[0].textContent = head; this.rows[1].textContent = short(pay, 68); this.rows[2].textContent = b64u(this.sig);
    this.json.textContent = JSON.stringify(body).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"exp/, ', "exp');
    const s = this.seq = (this.seq || 0) + 1;
    const want = await hmac(SECRET, enc(head + '.' + pay)), ok = same(want, this.sig);
    if (s !== this.seq) return;
    this.re.textContent = `HMAC-SHA256(secret, header.payload) = ${hex(want, 16)}…`;
    this.re2.textContent = `signature carried in the token      = ${hex(this.sig, 16)}…`;
    this.res.textContent = ok ? '✓ signature matches: accepted' : '✗ signature does not match: rejected';
    attr(this.res, { class: ok ? 'f-green' : 'f-ochre' });
    this.note.textContent = note;
  }
}

// ── fig 2 · a macaroon: a chain of HMACs ────────────────────────────────────
const ROOT = enc('photo-service-root-key-51c2');
const CAVEATS = ['op = read', 'path starts with /photos/', 'expires 2026-12-03'];
class BsMac extends Figure {
  build() {
    const svg = this.svgRoot(600, 300, 'A macaroon: each caveat is folded into the tag with HMAC, using the previous tag as the key. Anyone can add a caveat; removing one breaks the tag');
    if (!subtle) return noCrypto(this, svg, 'HMAC');
    txt(svg, 20, 26, 'MESSAGE', 'sl', 11); txt(svg, 330, 26, 'TAG = HMAC(key, message)', 'sl', 11);
    this.g = S('g', {}, svg);
    this.res = txt(svg, 20, 262, '', 't', 12);
    this.note = txt(svg, 20, 284, '', 't3', 11);
    this.n = 1; this.cut = false;
    const bar = H('div', { class: 'fc' }, this);
    this.addB = H('button', { class: 'pill', type: 'button', text: 'add a caveat' }, bar);
    this.cutB = H('button', { class: 'pill', type: 'button', text: 'remove the last caveat' }, bar);
    const rs = H('button', { class: 'pill', type: 'button', text: 'reset' }, bar);
    this.addB.onclick = () => { if (this.cut) { this.cut = false; } else this.n = Math.min(3, this.n + 1); this.paint(); };
    this.cutB.onclick = () => { this.cut = true; this.paint(); };
    rs.onclick = () => { this.n = 1; this.cut = false; this.paint(); };
    this.idleText = 'interactive';
    if (STILL) this.n = 3;
    this.paint();
  }
  async paint() {
    const s = this.seq = (this.seq || 0) + 1;
    const msgs = ['id: alice-photos', ...CAVEATS.slice(0, this.n)];
    const tags = []; let k = ROOT;
    for (const m of msgs) { k = await hmac(k, enc(m)); tags.push(k); }
    // the holder keeps the final tag; "removing" a caveat drops the message but can't rewind the tag
    const held = tags[tags.length - 1], shown = this.cut ? msgs.slice(0, -1) : msgs;
    let r = ROOT; for (const m of shown) r = await hmac(r, enc(m));
    if (s !== this.seq) return;
    const ok = same(r, held), g = this.g; g.replaceChildren();
    msgs.forEach((m, i) => {
      const y = 44 + i * 44, gone = this.cut && i === msgs.length - 1;
      box(g, 20, y, 280, 30, i === 0 ? 'f-panel s-rule' : 'f-panel s-green', { opacity: gone ? .35 : 1, 'stroke-dasharray': gone ? '4 3' : '0' });
      txt(g, 32, y + 19, m, i === 0 ? 't2' : 't', 12, { opacity: gone ? .4 : 1 });
      txt(g, 312, y + 19, '→', 't3', 12);
      txt(g, 326, y + 19, `${i === 0 ? 'HMAC(root key, id)' : `HMAC(tag ${i - 1}, caveat)`} = ${hex(tags[i], 8)}…`, 't2', 11);
      txt(g, 590, y + 19, `tag ${i}`, i === msgs.length - 1 ? 't' : 't3', 11, { 'text-anchor': 'end' });
    });
    const H2 = 44 + msgs.length * 44 + 54; attr(this.svg, { viewBox: `0 0 600 ${H2}` }); attr(this.res, { y: H2 - 34 }); attr(this.note, { y: H2 - 12 });
    this.addB.textContent = this.cut ? 'put it back' : 'add a caveat';
    this.addB.disabled = this.n >= 3 && !this.cut; this.cutB.disabled = this.cut || this.n < 2;
    this.res.textContent = `server, with the root key: ${hex(r, 10)}…   token: ${hex(held, 10)}…   ${ok ? '✓ accepted' : '✗ rejected'}`;
    attr(this.res, { class: ok ? 't' : 'f-ochre' });
    this.note.textContent = this.cut ? `Dropping the last caveat needs tag ${msgs.length - 2}, and HMAC can't run backwards.`
      : 'Adding a caveat needs only the last tag. Checking needs the root key.';
  }
}

// ── fig 3 · a biscuit: a chain of Ed25519 signatures ────────────────────────
const ED = { name: 'Ed25519' };
const AUTH = 'right("/photos/cat.jpg", "read"); right("/photos/cat.jpg", "write");';
const ATTEN = ['check if operation("read");', 'check if time($t), $t <= 2026-12-03T00:00:00Z;', 'check if resource($r), $r.starts_with("/photos/");'];
class BsChain extends Figure {
  build() {
    const svg = this.svgRoot(600, 388, 'A biscuit token as a chain of blocks. Each block is signed by the key whose public half the previous block carries, and the token carries the last private key so its holder can add a block');
    this.idleText = 'interactive';
    this.g = S('g', { style: 'font-variant-ligatures:none' }, svg);
    this.res = txt(svg, 20, 360, '', 't', 13); this.note = txt(svg, 20, 380, '', 't3', 11);
    const bar = H('div', { class: 'fc' }, this);
    const B = (t, f) => { const b = H('button', { class: 'pill', type: 'button', text: t }, bar); b.onclick = () => this.act(f); return b; };
    this.bAdd = B('attenuate', 'add'); this.bSeal = B('seal', 'seal'); this.bTam = B('edit block 1', 'tamper'); this.bDrop = B('drop the last block', 'drop'); B('reset', 'reset');
    if (!subtle) return noCrypto(this, svg, 'Ed25519');
    this.busy = this.reset().then(async () => { if (STILL) for (let i = 0; i < 3; i++) await this.add(); }).then(() => this.paint())
      .catch(() => { this.g.replaceChildren(); noCrypto(this, svg, 'Ed25519'); });
  }
  async keys() { return subtle.generateKey(ED, true, ['sign', 'verify']); }
  async raw(pub) { return new Uint8Array(await subtle.exportKey('raw', pub)); }
  async reset() {
    this.root = await this.keys();
    this.rootHex = hex(await this.raw(this.root.publicKey));
    this.blocks = []; this.sealed = null; this.msg = '';
    await this.push(AUTH, this.root.privateKey);
  }
  payload(b, prev) { return cat(enc(b.data), b.nextRaw, prev ? prev.sig : new Uint8Array()); }   // simplified: the spec adds tags, a version and the algorithm
  async push(data, signer) {
    const next = await this.keys(), b = { data, nextPub: next.publicKey, nextRaw: await this.raw(next.publicKey) };
    b.sig = new Uint8Array(await subtle.sign(ED, signer, this.payload(b, this.blocks[this.blocks.length - 1])));
    this.blocks.push(b);
    this.proof = next.privateKey;   // the holder now owns the key that signs the next block
    this.proofHex = hex(new Uint8Array(await subtle.exportKey('pkcs8', next.privateKey)).slice(16));
  }
  async add() { if (!this.sealed && this.blocks.length < 4) await this.push(ATTEN[this.blocks.length - 1], this.proof); }
  async act(f) {
    await this.busy;
    this.busy = (async () => {
      if (f === 'reset') await this.reset();
      if (f === 'add') { await this.add(); this.msg = ''; }
      if (f === 'seal') {
        const last = this.blocks[this.blocks.length - 1];
        this.sealed = new Uint8Array(await subtle.sign(ED, this.proof, cat(this.payload(last, this.blocks[this.blocks.length - 2]), last.sig)));
        this.proof = null; this.msg = 'sealed';
      }
      if (f === 'tamper' && this.blocks[1]) { this.blocks[1].data = 'check if true;'; this.msg = 'tamper'; }
      if (f === 'drop' && this.blocks.length > 1) { this.blocks.pop(); this.msg = 'drop'; }
    })();
    await this.busy; this.paint();
  }
  async verify() {
    const out = [];
    for (let i = 0; i < this.blocks.length; i++) {
      const b = this.blocks[i], prev = this.blocks[i - 1];
      out.push(await subtle.verify(ED, i ? prev.nextPub : this.root.publicKey, b.sig, this.payload(b, prev)));
    }
    const last = this.blocks[this.blocks.length - 1];
    let proofOk;
    if (this.sealed) proofOk = await subtle.verify(ED, last.nextPub, this.sealed, cat(this.payload(last, this.blocks[this.blocks.length - 2]), last.sig));
    else {   // the proof key must be the private half of the last block's next key: sign something and check
      const probe = enc('probe'); proofOk = await subtle.verify(ED, last.nextPub, await subtle.sign(ED, this.proof, probe), probe);
    }
    return { out, proofOk };
  }
  async paint() {
    const s = this.seq = (this.seq || 0) + 1;
    const { out, proofOk } = await this.verify();
    if (s !== this.seq) return;
    const g = this.g; g.replaceChildren();
    txt(g, 20, 24, `ROOT PUBLIC KEY ${this.rootHex}…  (the only thing a verifier needs)`, 'sl', 11);
    this.blocks.forEach((b, i) => {
      const y = 38 + i * 64;
      box(g, 20, y, 540, 54, i ? 'f-panel s-green' : 'f-panel s-rule');
      txt(g, 32, y + 17, i ? `block ${i} · added by the holder, signed with the key from the proof` : 'block 0 · authority, signed with the root private key', 't3', 10.5);
      txt(g, 32, y + 33, b.data, 't', 11);
      txt(g, 32, y + 48, `next public key ${hex(b.nextRaw)}…   signature ${hex(b.sig, 16)}…`, 't2', 10.5);
      mark(g, 574, y + 32, out[i], 15);
    });
    const y = 38 + this.blocks.length * 64;
    box(g, 20, y, 540, 34, 'f-panel s-ochre', { 'stroke-dasharray': '4 3' });
    txt(g, 32, y + 21, this.sealed ? `proof · sealed: final signature ${hex(this.sealed, 16)}…, no private key left`
      : `proof · next private key ${this.proofHex}…  (lets the holder sign one more block)`, 't', 11);
    mark(g, 574, y + 22, proofOk, 15);
    const ok = out.every(Boolean) && proofOk, H3 = y + 34 + 62;
    attr(this.svg, { viewBox: `0 0 600 ${H3}` }); attr(this.res, { y: H3 - 30 }); attr(this.note, { y: H3 - 9 });
    this.res.textContent = ok ? `✓ every signature checks out with the root public key: ${this.blocks.length} block${this.blocks.length > 1 ? 's' : ''}` : '✗ the chain is broken: token rejected';
    attr(this.res, { class: ok ? 'f-green' : 'f-ochre' });
    const bytes = this.blocks.reduce((n, b) => n + enc(b.data).length + 32 + 64, 0) + (this.sealed ? 64 : 32);
    this.note.textContent = {
      tamper: 'Block 1 changed after signing. Block 2 still verifies: it signs block 1\'s signature.',
      drop: 'The proof key belonged to the dropped block, so it no longer fits the last block.',
      sealed: 'Sealed: the private key became a signature, so nobody can add another block.',
    }[this.msg] || `about ${bytes} bytes: each block adds its Datalog, a 32-byte key, a 64-byte signature`;
    this.bAdd.disabled = !!this.sealed || this.blocks.length >= 4 || !ok;
    this.bSeal.disabled = !!this.sealed || !ok; this.bTam.disabled = this.blocks.length < 2 || this.msg === 'tamper'; this.bDrop.disabled = this.blocks.length < 2;
  }
}

// ── fig 4 · the authorizer: a tiny Datalog ──────────────────────────────────
// Parses facts, `check if` and `allow if` with atoms and one method, $v.starts_with("..."). No rules, no negation.
const tok = (s) => s.match(/\$\w+\.starts_with\("[^"]*"\)|\w+\([^)]*\)/g);
const term = (a) => (a.startsWith('$') ? { v: a } : { c: a.replace(/^"|"$/g, '') });
const parse = (s) => {
  const kind = s.startsWith('check if') ? 'check' : s.startsWith('allow if') ? 'allow' : 'fact';
  const body = tok(s).map((t) => {
    const m = t.match(/^\$(\w+)\.starts_with\("(.*)"\)$/);
    if (m) return { sw: '$' + m[1], pre: m[2] };
    const [, p, args] = t.match(/^(\w+)\((.*)\)$/);
    return { p, args: args.split(',').map((a) => term(a.trim())) };
  });
  return { kind, body, text: s };
};
function holds(body, facts, env = {}) {
  if (!body.length) return true;
  const [a, ...rest] = body;
  if (a.sw) return env[a.sw] != null && env[a.sw].startsWith(a.pre) && holds(rest, facts, env);
  return facts.some((f) => {
    if (f.p !== a.p || f.args.length !== a.args.length) return false;
    const e = { ...env };
    for (let i = 0; i < a.args.length; i++) {
      const t = a.args[i], c = f.args[i].c;
      if (t.c != null) { if (t.c !== c) return false; } else if (e[t.v] == null) e[t.v] = c; else if (e[t.v] !== c) return false;
    }
    return holds(rest, facts, e);
  });
}
const BLOCKS = [
  ['right("/photos/cat.jpg", "read");', 'right("/photos/cat.jpg", "write");', 'right("/notes/todo.txt", "read");'],
  ['check if operation("read");'],
  ['check if resource($r), $r.starts_with("/photos/");'],
  ['right("/notes/todo.txt", "write");'],
];
const POLICY = 'allow if right($r, $op), resource($r), operation($op);';
class BsAuth extends Figure {
  build() {
    const svg = this.svgRoot(600, 312, 'A biscuit authorizer: the token\'s blocks and the request\'s facts are checked with Datalog. Every check must pass and an allow policy must match. Facts from added blocks are not trusted by the authorizer');
    this.g = S('g', {}, svg);
    this.res = txt(svg, 20, 282, '', 't', 13); this.why = txt(svg, 20, 302, '', 't3', 11);
    this.req = { r: '/photos/cat.jpg', op: 'read' }; this.on = [true, true, true, false];
    const bar = H('div', { class: 'fc' }, this);
    H('span', { text: 'request' }, bar);
    pills(this, [['/photos/cat.jpg', 'cat.jpg'], ['/notes/todo.txt', 'todo.txt']], this.req.r, (v) => { this.req.r = v; this.paint(); });
    pills(this, [['read', 'read'], ['write', 'write']], 'read', (v) => { this.req.op = v; this.paint(); });
    H('span', { text: 'blocks' }, bar);
    [1, 2, 3].forEach((i) => {
      const b = H('button', { class: 'pill', type: 'button', text: `block ${i}`, 'aria-pressed': String(this.on[i]) }, bar);
      b.onclick = () => { this.on[i] = !this.on[i]; b.setAttribute('aria-pressed', String(this.on[i])); this.paint(); };
    });
    this.paint();
  }
  paint() {
    const g = this.g; g.replaceChildren();
    const auth = [`resource("${this.req.r}");`, `operation("${this.req.op}");`].map(parse), pol = parse(POLICY);
    const blocks = BLOCKS.map((lines, i) => (this.on[i] ? lines.map(parse) : []));
    const facts = (origins) => [...auth, ...blocks.flatMap((b, i) => (origins.includes(i) ? b : []))].filter((x) => x.kind === 'fact').map((x) => x.body[0]);
    let y = 24, failed = null;
    txt(g, 20, y, 'TOKEN', 'sl', 11);
    BLOCKS.forEach((lines, i) => {
      y += 20;
      const on = this.on[i];
      txt(g, 20, y, i ? `block ${i}` : 'block 0', 't3', 10.5, { opacity: on ? 1 : .4 });
      if (!on) { txt(g, 92, y, `${lines[0]}  (not attached)`, 't3', 11, { opacity: .4 }); return; }
      lines.forEach((l, j) => {
        if (j) y += 17;
        const st = blocks[i][j];
        txt(g, 92, y, l, i === 3 ? 't2' : 't', 11);
        if (st.kind === 'check') {
          const ok = holds(st.body, facts([0, i]));   // a block's checks see the authority, the authorizer and the block itself
          if (!ok && failed == null) failed = i;
          mark(g, 580, y + 1, ok, 13);
        }
      });
      if (i === 3) { y += 16; txt(g, 92, y, 'only block 3 trusts this fact, the authorizer never sees it', 'hand', 13); }
    });
    y += 32; txt(g, 20, y, 'AUTHORIZER  (written by the service, for this request)', 'sl', 11);
    auth.forEach((a) => { y += 19; txt(g, 92, y, a.text, 't', 11); });
    y += 19; txt(g, 92, y, POLICY, 't', 11);
    const allow = holds(pol.body, facts([0]));   // policies trust the authority block and the authorizer only
    mark(g, 580, y + 1, allow, 13);
    const ok = failed == null && allow, H4 = y + 62;
    attr(this.svg, { viewBox: `0 0 600 ${H4}` }); attr(this.res, { y: H4 - 32 }); attr(this.why, { y: H4 - 11 });
    this.res.textContent = ok ? '✓ allowed' : '✗ denied';
    attr(this.res, { class: ok ? 'f-green' : 'f-ochre' });
    this.why.textContent = failed != null ? `block ${failed}'s check failed, so the request is denied whatever the policies say.`
      : allow ? 'Every check passed and the allow policy matched a right from block 0.'
        : `No trusted right("${this.req.r}", "${this.req.op}") exists, so no allow policy matched.`;
  }
}

define({ 'bs-jwt': BsJwt, 'bs-mac': BsMac, 'bs-chain': BsChain, 'bs-auth': BsAuth });
