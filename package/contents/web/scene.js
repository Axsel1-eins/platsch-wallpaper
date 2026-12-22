/* =====================================================================
   SZENE  –  Strahlen, die von oben ins Becken fallen
   Trifft ein Strahl auf einen Klecks oder den Mauszeiger, wird er dort zu
   Teilchen (fluid.js) und spritzt zur Seite.
   ===================================================================== */
const SPRING = -14;                                       // hier oben, außerhalb des Bildes, beginnt jeder Strahl

/* Strahl, der auf dem ersten festen Körper unter ihm landet und dort zu Teilchen wird, sonst im Becken. */
class Jet extends Stream {
  constructor(x, y0, w, c, v0) { super(x, y0, y0, w, c, v0); this.debt = 0; this.side = 1; this.solid = null; this.y1 = this.aim(); }
  aim() { const q = Ledges.under(this); this.solid = q && q.o; return q ? q.y : Pool.surface(this.foot) + 5; }
  edge(y, time) {                                         // am Aufprall wird der Strahl breit und geht in den Film über
    const e = super.edge(y, time), d = this.y1 - y;
    if (this.solid && this.landed && d < 15) e[1] *= 1 + 1.1 * (1 - d / 15) ** 2.4;
    return e;
  }
  step(dt) {
    if (this.goal !== undefined) this.drag(clamp(this.x + clamp((this.goal - this.x) * dt * 16, -1500 * dt, 1500 * dt), 4, view.cw - 4), dt); else if (this.past) this.drag(this.x, dt);
    const y = this.aim();
    if (y < this.y1 - 9 && this.head > y + 9) {           // etwas ist dazwischengekommen: der untere Teil reißt ab und fällt weiter
      const q = new Stream(this.x, this.y0, this.head, this.w, this.c, this.v0);
      Object.assign(q, { past: this.past && this.past.slice(), pi: this.pi, pt: this.pt, on: false, tail: y + 6, vt: this.speed(y), head: this.head, vh: this.vh, f: this.f, far: this.far, wet: this.wet }); Acts.rest.push(q);
      this.head = y; this.wet = false;
    }
    this.y1 = y; super.step(dt);
    if (this.landed) this.vh = this.speed(this.y1);
    if (!this.landed || this.tail >= this.y1) return;
    if (!this.solid) { Pool.hit(this, dt); return; }
    const o = this.solid, r = Fluid.SIZE, v = Math.min(420, this.speed(this.y1)), half = this.wide / 2;
    this.debt = Math.min(6, this.debt + this.w * this.v0 * .44 * dt / (r * r));
    if (o.ink) o.ink(this.c, this.w * this.v0 * .13 * dt, this.foot);
    if (o.push) o.push(this.w * dt * 9, this.foot);
    for (; this.debt >= 1; this.debt--) {                 // der Aufprall lenkt den Strahl nach beiden Seiten um
      const s = this.side = -this.side, up = Math.random() < .045;           // ab und zu springt ein Tropfen hoch
      if (up) Fluid.add(this.foot + s * (half + 4), this.y1 - r * 2.4, s * rand(50, 150), -rand(130, 270), this.c);
      else Fluid.add(this.foot + s * half * rand(.75, 1.15), this.y1 - r * rand(.55, 1.2), s * (v * .5 + 45) * rand(.85, 1.15), v * .1, this.c);
    }
  }
}

const Acts = {
  rain: [], back: [], front: [], rest: [],                // vordere Strahlen, ferne dahinter, (front bleibt leer), abgerissene Stücke
  next: .2, nextBack: .1,
  get most() { return Math.max(0, Math.ceil(Opts.jets * .4) - (Pace.level > 1 ? 1 : 0)); },
  get mostBack() { return Math.max(0, Opts.jets - Math.ceil(Opts.jets * .4)); },

  reset() { this.rain = []; this.back = []; this.rest = []; this.next = .2; this.nextBack = .1; Fluid.clear(); Blobs.reset(); },      // nach einer Größenänderung ruhig neu beginnen
  step() {
    this.drizzle();
    for (const name of ['back', 'rain']) { for (const q of this[name]) q.step(DT); this[name] = this[name].filter(q => !q.gone); }
    for (const q of this.rest) { q.y1 = Pool.surface(q.foot) + 5; if (q.landed && !q.gone) Pool.hit(q, DT); q.step(DT); }
    this.rest = this.rest.filter(q => !q.gone);
    Fluid.cores = []; for (const list of [this.rain, this.back]) for (const q of list) if (q.solid && q.landed && q.tail < q.y1 - 12) { const d = q.foot - q.solid.x; Fluid.cores.push({ x: q.foot, y: q.y1, r: q.wide * .5, dir: Math.abs(d) < 14 ? 0 : Math.sign(d) }); }
    Fluid.step(DT);
  },
  drizzle() {
    this.steer(); const crowd = this.crowd;
    for (const [list, flow, most] of [[this.rain, 34, this.most], [this.back, 12, this.mostBack]]) list.forEach((q, i) => { if (!q.on) return; q.left -= DT; Pool.add(q.w * flow * DT * Math.max(1, view.cw * view.ch / 3e5) / crowd); if (q.left <= 0 || i >= most) q.on = false; });
    this.next = this.feed(this.rain, this.most, this.next, 7, () => rand(.4, 1.4), () => this.pour(this.rain, this.most, rand(9, 15), 70, rand(4, 8)));
    this.nextBack = this.feed(this.back, this.mostBack, this.nextBack, 10, () => rand(.25, .8), () => this.pour(this.back, this.mostBack, rand(4, 8), 30, rand(3.5, 8)));
  },
  /* Wie viele Strahlen fallen, ist nicht begrenzt. Bis usual reicht der ruhige Takt, darüber kommen sie entsprechend schneller nach.
     Bis 40 fallen immer alle. Darüber wächst allow langsam, solange das Gerät mitkommt, und sinkt langsam, wenn nicht. Kein Strahl wird dafür
     abgestellt: Jeder fällt zu Ende, es kommen nur weniger nach. So bleibt der Regen gleichmäßig.
     crowd: Viele Strahlen teilen sich Farbe und Wucht, sonst würden sie das Becken an die Decke drücken. */
  gap: 16,
  get count() { return this.rain.length + this.back.length; },
  get crowd() { return Math.max(1, this.count / 16); },
  load() { const goal = 1000 / Math.min(60, Pace.fps); return Math.max(Platsch.ms / goal / (Pace.full > 2 ? .72 : .46), this.gap / goal / 1.2); },      // über 1: das Gerät ist ausgelastet
  allow: 40,
  steer() {
    const n = this.count, load = this.load();
    if (load < .9) { if (n > this.allow * .85) this.allow *= 1 + .2 * DT; }
    else if (load > 1.1) this.allow = Math.max(40, Math.min(this.allow, Math.max(this.allow * (1 - .08 * DT), n * .85)));
  },
  feed(list, most, wait, usual, pause, pour) {
    wait -= DT; const k = Math.max(1, most / usual * 1.3);
    for (let i = 1 + list.length * .012; wait <= 0 && i > 0; i--) { wait += pause() / k; if (this.count < this.allow) pour(); }
    return Math.max(wait, -.05);
  },
  pour(list, most, w, gap, left) {                        // neuer Strahl an einer freien Stelle, sonst später noch einmal
    if (list.length >= most || most <= 16 && Fluid.n > Fluid.cap * .82) return;
    gap = Math.min(gap, view.cw / most * .5);
    for (let i = 0; i < 9; i++) {
      const x = rand(20, view.cw - 20); if (list.some(q => Math.abs(q.x - x) < gap)) continue;
      const q = new Jet(x, SPRING, w, Paint.strong()); q.left = left; q.far = list === this.back; list.push(q); return;
    }
  }
};

/* Von der Seite gesehen: Farbe kann weder vor noch hinter einem Körper vorbei. */
const Ledges = {
  under(q) {                                              // erster runder Körper unter einem Strahl
    let best = null;
    for (const o of Fluid.finger ? [...Fluid.solids, Fluid.finger] : Fluid.solids) {
      const x = q.at(o.y), d = Math.abs(x - o.x); if (d >= o.r) continue;
      const y = o.y - Math.sqrt(o.r * o.r - d * d); if (y > q.y0 + 4 && (!best || y < best.y) && y < Pool.surface(clamp(x, 0, view.cw))) best = { o, y };
    }
    return best;
  }
};
const Ramps = { sync() { Fluid.solids = Blobs.solids; } };

const Scene = {
  last: null, time: 0,
  step() {
    const t = Touch;
    Fluid.finger = t.on && t.y > -50 ? Object.assign(Fluid.finger || {}, { x: t.x, y: t.y, vx: t.vx, vy: t.vy, r: 20 }) : null;
    Acts.step(); if (Opts.blobs) Blobs.step(DT); else Blobs.fade(DT); if (Opts.octo) Tinto.live(DT);
  },
  draw(c) {
    const all = [...Acts.back, ...Acts.rest, ...Acts.rain], free = q => !q.solid || !q.landed; Stream.rough = clamp(all.length / 20, 1, 6);
    for (const q of all) if (free(q)) q.draw(c, this.time);
    Blobs.riders(c); Blobs.far(c); Pool.draw(c, .97); Blobs.bathe(c); Fluid.draw(c);
    for (const q of all) if (!free(q)) q.draw(c, this.time);
    Blobs.over(c); Blobs.mess(c);
  },
  move(x, y) {                                            // taucht der Zeiger schnell ein oder auf, spritzt es
    const h = this.last, was = h && h[1] < Pool.surface(h[0]), now = y < Pool.surface(x); this.last = [x, y];
    if (h && was !== now && Math.abs(Touch.vy) > 240) Pool.splash(x, Math.min(330, Math.abs(Touch.vy) * .4) * (now ? -1 : 1), 14);
  },
  down(x, y) {                                            // Linksklick: Klecks hüpft, Tinto erschrickt, sonst neue Farbe
    const b = Blobs.at(x, y); if (b) { b.joy = 1; b.hop(330); return; }
    if (Tinto.over(x, y)) { Tinto.poke(); return; }
    const c = Paint.strong();
    if (y < Pool.surface(x) - 6) { Fluid.burst(x, Math.max(20, y), c); return; }      // in der Luft entsteht eine Kugel Farbe
    Pool.splash(x, 330, 16); Pool.spray(x, Pool.surface(x) - 3, paintOf(c), 22, 380);
    for (let i = 0; i < 26; i++) { const a = rand(0, 6.3), v = rand(40, 260); Pool.add1(x + Math.cos(a) * 12, y + Math.sin(a) * 12, Math.cos(a) * v, Math.sin(a) * v, paintOf(c)); }
  }
};
