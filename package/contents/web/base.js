/* =====================================================================
   GRUNDLAGEN  –  Rechenhelfer, Farben, Einstellungen, Zeiger
   Alles, was die Dateien aus dem Spiel „Platsch“ voraussetzen, hier in der
   kleinsten Fassung: kein Ton, kein Speichern, keine Menüs.
   ===================================================================== */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const DT = 1 / 120;

const canvas = document.getElementById('bild'), ctx = canvas.getContext('2d', { alpha: false });
const view = { cw: 0, ch: 0, dpr: 1, zoom: 1 };           // cw und ch: Größe der Szene, dpr: Gerätepixel je Einheit

/* Einstellungen, wie sie auch im Dialog von Plasma stehen */
const Opts = { fps: 60, fill: 45, jets: 8, blobs: true, octo: true, mix: 40, mouse: true };

/* ---- Farben ---- */
const COLORS = ['#19d3fa', '#d91bb8', '#ffe01b', '#ff8412', '#2350f5', '#4fd12c', '#e8152d', '#7f2ee6'];      // nur satte Farben, blasse würden alles ausbleichen
const Paint = {
  bag: [], last: -1,
  strong() {                                              // alle Farben einmal, dann neu gemischt, nie zweimal dieselbe hintereinander
    if (!this.bag.length) {
      this.bag = COLORS.map((_, i) => i);
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      if (this.bag[this.bag.length - 1] === this.last) this.bag.reverse();
    }
    return this.last = this.bag.pop();
  }
};
const ink = c => typeof c === 'string' ? c : COLORS[c];
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
function mix(color, to, k) {
  const a = channels(color.startsWith('#') ? color : '#000000'), b = channels(to);
  return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], k))).join() + ')';
}
// Farben mischen wie beim Malen: gerechnet wird mit Rot, Gelb und Blau, damit Blau und Gelb Grün ergeben (Verfahren nach Sugita)
const toPaint = ([r, g, b]) => {
  const w = Math.min(r, g, b); r -= w; g -= w; b -= w;
  const y = Math.min(r, g), p = [r - y, (g + y) / 2, (b + g - y) / 2], k = Math.max(...p) / (Math.max(r, g, b) || 1) || 1, dark = 1 - Math.max(r, g, b) - w;
  return p.map(v => v / k + dark);
};
const paintOf = c => toPaint(channels(ink(c)).map(v => v / 255));
const blend = (a, b, t) => {                              // ein Ausgleich verhindert, dass gemischte Farben blass werden
  const p = a.map((v, i) => lerp(v, b[i], t)), low = Math.min(...p), top = Math.max(...p);
  if (top - low < 1e-6) return p;
  const k = Math.max(1, (lerp(Math.max(...a), Math.max(...b), t) - low) / (top - low));
  return p.map(v => Math.min(1, low + (v - low) * k));
};

/* ---- Was es im Spiel gibt und hier fehlt ---- */
const Prefs = { calm: false, effects: true };
const Tilt = { gx: 0, gy: 1, px: 0, py: 0, shake: 0 };    // ein Bildschirm steht immer aufrecht
const Sound = { tone() {}, glug() {}, pick() {}, boom() {} };
const Jelly = { solid: null, gone: true };                // kein Knopf „Spielen“
const Menu = { held: null };

/* ---- Mauszeiger. Ruht er, schließt sich das Wasser wieder um ihn. ---- */
const Touch = {
  on: false, x: 0, y: 0, vx: 0, vy: 0, t: 0, still: 1, down: false,
  now() { return performance.now(); },
  move(x, y) {
    const t = this.now(), dt = clamp((t - this.t) / 1000, .004, .1), k = this.on ? .5 : 0;
    this.vx = k ? lerp(this.vx, clamp((x - this.x) / dt, -1100, 1100), k) : 0; this.vy = k ? lerp(this.vy, clamp((y - this.y) / dt, -1100, 1100), k) : 0;
    if (Math.hypot(x - this.x, y - this.y) > .5 || !this.on) this.still = 0;
    this.on = true; this.x = x; this.y = y; this.t = t;
  },
  lift() { this.on = false; this.vx = this.vy = 0; },
  step(dt) { this.still += dt; if (this.still > .05) { const k = Math.exp(-dt * 14); this.vx *= k; this.vy *= k; } },
  get finger() { return this.on && this.still < .7 ? { x: this.x, y: this.y, vx: this.vx, vy: this.vy, r: Math.max(30, 24 + Math.hypot(this.vx, this.vy) * .03) * (this.still < .3 ? 1 : 1 - (this.still - .3) / .4 * .9) } : null; }
};
