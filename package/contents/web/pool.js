/* =====================================================================
   BECKEN  –  ein Tank (tank.js) über den ganzen Bildschirm
   Anders als im Spiel steigt es nur bis zur eingestellten Füllhöhe.
   Danach weichen die ältesten Farben den neuen: Die Strahlen bringen
   immer frische Farbe, darum bleibt das Becken bunt, obwohl es mischt.
   ===================================================================== */
class Basin extends Tank {
  constructor() { super(); Object.assign(this, { TICK: 1 / 60, wait: 0, key: '', depot: [], drag: .9, vivid: .85, stir: 0 }); }
  get high() { return view.ch * Opts.fill / 100; }        // so hoch darf es stehen

  /* Mischstärke 0 bis 100. Gemischt wird wie in einem Glas, in dem man rührt: Langsame Wirbel falten die Farben ineinander (flow),
     und an den feinen Schlieren verlaufen sie (stir, im Farbbild von dye.js). blend, der Farbtausch der Teilchen, ist allein fast unsichtbar.
     Unter .0004 rundet die Grafikkarte die Farben blass, darum der Sprung. part: blasse Schlieren trennen sich wieder, sonst würde alles einfarbig.
     Je stärker gemischt wird, desto schwächer muss part sein, sonst heben sich beide auf. Auch die Maus (might) richtet sich danach. */
  tune() {
    const k = Opts.mix / 100; this.flow = 190 * k; this.might = Math.min(3, k / .4);
    if (!k) { this.blend = .00004; this.stir = 0; this.part = .07; return; }
    this.blend = .0008 * 40 ** k; this.stir = .0004 * Math.exp(4.3 * k ** 2.5); this.part = .097 - .08 * clamp((k - .4) / .6, 0, 1);
  }
  whirl(dt) {                                             // sechs träge Wirbel, die kommen und gehen
    if (!this.flow || !this.n) return;
    const E = this.eddies || (this.eddies = Array.from({ length: 6 }, (_, i) => ({ t: 9, life: 1, way: i % 2 ? 1 : -1 }))), deep = this.high;
    for (const e of E) if ((e.t += dt) >= e.life) { e.t = 0; e.life = rand(5, 11); e.x = rand(0, view.cw); e.y = view.ch - rand(.1, .75) * deep; e.r = rand(.5, 1) * Math.max(120, deep * .8); e.vx = rand(-25, 25); e.way = -e.way; }
    for (const e of E) {
      e.x += e.vx * dt; const a = this.flow * Math.sin(Math.PI * e.t / e.life) * e.way * dt * 2.6 / e.r, r2 = e.r * e.r;
      for (let i = 0; i < this.n; i++) { const dx = this.x[i] - e.x, dy = this.y[i] - e.y, q = (dx * dx + dy * dy) / r2; if (q < 1) { const k = a * (1 - q); this.vx[i] -= dy * k; this.vy[i] += dx * k; } }
    }
  }
  /* Umrühren mit der Maus: Wo sie zieht, verlaufen die Farben wie unter einem Pinsel ineinander. Je schneller, desto mehr. Der ganze Weg
     seit dem letzten Schritt zählt, sonst bliebe bei schnellen Zügen eine Punktreihe. age macht die Teilchen frisch: dye.js übernimmt dann ihre Farbe. */
  brush(dt) {
    const f = this.finger, h = this.trail; this.trail = f && { x: f.x, y: f.y }; if (!f || !h) return;
    const ux = f.x - h.x, uy = f.y - h.y, way = Math.hypot(ux, uy); if (way < .5 || !this.might) return;
    const R = f.r * 1.15, R2 = R * R, k = 1 - Math.exp(-way / 18 * this.might), steps = Math.min(12, Math.ceil(way / (R * .7)));
    for (let m = 1; m <= steps; m++) {
      const cx = h.x + ux * m / steps, cy = h.y + uy * m / steps, near = []; let a = 0, b = 0, c = 0, w = 0;
      for (let i = 0; i < this.n; i++) { const dx = this.x[i] - cx, dy = this.y[i] - cy, d = dx * dx + dy * dy; if (d < R2) { const g = 1 - d / R2; near.push(i, g); a += this.r[i] * g; b += this.ye[i] * g; c += this.b[i] * g; w += g; } }
      if (near.length < 6) continue; const all = [a / w, b / w, c / w];
      for (let j = 0; j < near.length; j += 2) {
        const i = near[j], g = Math.min(1, near[j + 1] * 1.5) * k, q = blend([this.r[i], this.ye[i], this.b[i]], all, g);
        this.r[i] = q[0]; this.ye[i] = q[1]; this.b[i] = q[2]; this.top[i] = Math.max(...q); this.age[i] = Math.max(this.age[i], this.time - .3 * (1 - Math.min(1, near[j + 1] * 2)));
      }
    }
    this.calm = 0;
  }
  /* Farbquellen am Grund: Reine Farbe steigt auf und wird von den Wirbeln mitgenommen. Ohne sie wäre das Becken nach zwei Minuten einfarbig. */
  bloom(dt) {
    if (!this.flow || !this.n) return;
    const S = this.springs || (this.springs = []), many = Opts.mix < 20 ? 1 : 2;
    while (S.length < many) S.push({ t: 0, life: 0 });
    S.length = many;
    for (const e of S) {
      if ((e.t += dt) >= e.life) Object.assign(e, { t: 0, life: rand(4, 8), x: rand(60, view.cw - 60), way: rand(-40, 40), r: rand(45, 85), p: paintOf(Paint.strong()) });
      const k = Math.sin(Math.PI * Math.min(1, e.t / e.life)), r = e.r * k; if (r < this.s) continue; e.x += e.way * dt;
      for (let i = 0; i < this.n; i++) {
        const dx = this.x[i] - e.x, dy = view.ch - this.y[i]; if (dx > r || dx < -r || dy > r || dx * dx + dy * dy > r * r) continue;
        this.r[i] = e.p[0]; this.ye[i] = e.p[1]; this.b[i] = e.p[2]; this.top[i] = Math.max(...e.p); this.age[i] = this.time; this.vy[i] -= 420 * k * dt;
      }
    }
  }
  fit() {
    const key = [view.cw, view.ch, Pace.level, Opts.fill].join(); if (key === this.key) return; this.key = key;
    const all = view.cw * view.ch, share = clamp(Opts.fill / 100, .1, 1), first = !this.cap;
    const most = clamp(4200 * Math.sqrt(all / 3e5), 3400, 6600) * [1, .62, .4][Pace.level] * Math.min(2, Math.sqrt(1 / share)), s = Math.sqrt(all / most / .95);      // steht das Becken niedriger, dürfen die Teilchen feiner sein
    super.fit(0, 0, view.cw, view.ch, s, Math.floor(most), Math.min(1.5, Math.sqrt((Pace.level ? 5e5 : 1.1e6) / all)));
    const goal = Math.floor(this.high * view.cw / this.area), have = this.n, want = Math.max(0, Math.floor(goal * (first ? .7 : 1)) - have), c = [0, 1, 2, 3].map(() => paintOf(Paint.strong()));
    this.depot = Array.from({ length: want }, (_, i) => c[Math.min(3, i / want * 4 | 0)]);      // quillt von unten herein
  }
  wetAt(x, y) { return this.at(x, y) > .55; }
  add(area) { this.owed = Math.min(this.owed + area, this.area * 20); }      // so viel Farbe steht dem nächsten Strahl zu
  hit(q, dt) {                                            // laufender Strahl: neue Teilchen mit seinem Schwung
    const p = paintOf(q.c), w = q.wide, x = q.foot, y = this.surface(x), v = Math.min(360, q.speed(y));
    if (!q.wet) { q.wet = true; this.splash(x, Math.min(300, 60 + w * 14) / Acts.crowd, 6 + w * .6); }
    q.due = Math.min(4, (q.due || 0) + Math.min(this.owed / this.area, w * 26 * dt / this.area / Acts.crowd));
    for (; q.due >= 1 && this.owed >= this.area; q.due--) { this.owed -= this.area; this.add1(x + rand(-.45, .45) * w, y - rand(2, 8), rand(-20, 20), v, p); }
    if (Math.random() < dt * w * .35 / Acts.crowd) this.kick(x, y, w * 1.2, 90 + w * 6);
  }
  kick(x, y, r, force) {                                  // ein paar Tropfen springen hoch
    if (!this.n) return;
    let left = 3; for (let k = 0; k < 40 && left; k++) { const i = Math.random() * this.n | 0; if (Math.abs(this.x[i] - x) < r * 2 && this.y[i] < y + 10) { this.vy[i] -= rand(.6, 1.2) * force * 1.6; this.vx[i] += rand(-.6, .6) * force; left--; } }
  }
  take(x, y, p, vx, vy) { if (Math.random() < .5 * Fluid.SIZE ** 2 / this.area) this.add1(x, y, vx * .7, vy * .7, p); else if (this.n) this.splash(x, Math.min(vy, 500) * .03, 6); }      // ein Teilchen der Strahlen taucht ein

  step(dt) {
    this.fit(); this.tune(); this.wait = Math.min(this.wait + dt, .05);
    const at = Touch.finger;
    this.finger = at ? { x: at.x, y: at.y, vx: at.vx, vy: at.vy, r: Math.max(48, 40 + Math.hypot(at.vx, at.vy) * .035) } : null;
    this.movers = Blobs.movers;
    this.most = Math.min(this.cap, Math.floor(this.high * view.cw / this.area));
    while (this.wait >= this.TICK) { this.wait -= this.TICK; this.tide(); this.whirl(this.TICK); this.bloom(this.TICK); this.brush(this.TICK); super.step(this.TICK, 0, 1000, this.stir); }
  }
  tide() {                                                // zu viel läuft unten ab, fehlt etwas, quillt es unten herein
    const k = Math.ceil(this.cap / 130);
    if (this.n > this.most) for (let i = 0; i < k && this.n > this.most; i++) { let q = 0; for (let m = 0; m < 6; m++) { const j = Math.random() * this.n | 0; if (!m || this.y[j] > this.y[q]) q = j; } this.drop(q); this.calm = 0; }
    else for (let i = 0; i < k && this.depot.length && this.n < this.most; i++) this.add1(rand(4, view.cw - 4), view.ch - rand(2, this.s * 2), 0, -120, this.depot.pop());
  }
  draw(c, alpha) { if (this.cap && (this.n || this.box)) this.show(c, alpha, { shade: .42, gx: 0, gy: 1 }, null); }
}
const Pool = new Basin();
