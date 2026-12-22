/* Farbstrahl im freien Fall, aus dem Spiel „Platsch“ (paint.js). */
const FALL_G = 1000;
class Stream {
  static rough = 1;                                       // bei sehr vielen Strahlen werden die Umrisse gröber gezeichnet, 1 bis 6
  constructor(x, y0, y1, w, c, v0 = 300) { this.x = x; this.y0 = y0; this.y1 = y1; this.w = w; this.c = c; this.v0 = v0; this.head = this.tail = y0; this.vh = this.vt = v0; this.on = true; this.f = rand(0, 6); }
  get paint() { return this.far ? 'rgb(' + channels(ink(this.c)).map((v, i) => Math.round(lerp([38, 22, 84][i], v, .45))).join() + ')' : ink(this.c); }   // ferne Strahlen sind dunkler
  get landed() { return this.head >= this.y1; }
  get gone() { return !this.on && this.tail >= this.y1; }
  // Wird die Quelle bewegt, ist das Wasser weiter unten noch dort, wo sie vorhin war: der Strahl schwingt hinterher.
  drag(x, dt) {
    if (!this.past) { if (Math.abs(x - this.x) < .02) return; this.past = new Float32Array(120).fill(this.x); this.pi = 0; this.pt = 0; }
    this.x = x; for (this.pt += dt; this.pt >= 1 / 60; this.pt -= 1 / 60) { this.pi = (this.pi + 1) % 120; this.past[this.pi] = x; }
  }
  at(y) {
    if (!this.past) return this.x;
    const a = clamp((this.speed(y) - this.v0) / FALL_G * 60 - this.pt * 60, 0, 118), i = a | 0, p = this.past[(this.pi - i + 240) % 120], q = this.past[(this.pi - i + 239) % 120];
    return p + (q - p) * (a - i);
  }
  get foot() { return this.at(this.y1); }                 // hier trifft er auf
  speed(y) { return Math.sqrt(this.v0 * this.v0 + 2 * FALL_G * Math.max(0, y - this.y0)); }
  slim(y) { return Math.max(.46, Math.sqrt(this.v0 / this.speed(y))); }       // Breite gegenüber der Quelle
  get wide() { return this.w * this.slim(this.y1); }                          // Breite beim Auftreffen
  step(dt) {
    this.vh += FALL_G * dt; this.head = Math.min(this.y1, this.head + this.vh * dt);
    if (this.on) { this.tail = this.y0; this.vt = this.v0; return; }
    this.vt += FALL_G * dt; this.tail = Math.min(this.y1, this.tail + this.vt * dt);
  }
  edge(y, time) {                                         // Mitte und halbe Breite an der Stelle y
    const v = this.speed(y), age = (v - this.v0) / FALL_G, grow = Math.min(1, age / .9), om = 2 * Math.PI * this.v0 / (3.1 * this.w), ph = om * (time - age) + this.f;
    const amp = clamp(1.5 / this.w, .05, .34) * (.15 + .85 * grow);
    let h = this.w / 2 * this.slim(y) * (1 + amp * (.68 * Math.sin(ph) + .32 * Math.sin(ph * 1.83 + 1.3)));
    if (!this.on) {                                       // kurz hinter dem Abriss schnürt sich der Strahl zu Tropfen ab
      const back = age - (this.vt - this.v0) / FALL_G, e = clamp(1 - back / .15, 0, 1);
      h *= 1 - e + e * Math.max(0, .3 + 1.15 * Math.sin(ph * 1.35)); h *= Math.min(1, (y - this.tail) / 5);
    }
    if (!this.landed) { const d = this.head - y, k = this.w * .8; if (d < k * 3) h *= d < k ? 1.22 * Math.sqrt(Math.max(0, 1 - (1 - d / k) ** 2)) : 1 + .22 * (1 - (d - k) / (2 * k)); }      // rundes, etwas dickeres vorderes Ende
    return [this.at(y) + this.w * .13 * grow * Math.sin(3.1 * (time - age) + this.f), Math.max(0, h)];
  }
  draw(c, time) {
    const a = this.tail, b = this.head, len = b - a;
    if (len < 1) return;
    const n = Math.max(4, Math.ceil(len / (this.solid ? 3 * Math.min(2, Stream.rough) : this.on && this.landed ? 9 * Stream.rough : 6 * Math.min(3, Stream.rough)))), line = [];
    for (let i = 0; i <= n; i++) { const y = a + len * i / n; line.push([y, ...this.edge(y, time)]); }
    const side = (k, m) => line.forEach(([y, x, h], i) => i ? c.lineTo(x + h * k, y) : m ? c.moveTo(x + h * k, y) : c.lineTo(x + h * k, y)), back = k => { for (let i = n; i >= 0; i--) c.lineTo(line[i][1] + line[i][2] * k, line[i][0]); };
    c.beginPath(); side(-1, true); back(1); c.closePath();
    if (this.far) { c.fillStyle = this.paint; c.fill(); return; }
    if (this.shade !== this.paint) { this.shade = this.paint; this.dark = mix(this.shade, '#12062e', .34); this.light = mix(this.shade, '#ffffff', .42); }
    const bent = this.past && Math.abs(this.at(b) - this.x) > 3, g = bent ? null : c.createLinearGradient(this.x - this.w / 2, 0, this.x + this.w / 2, 0);     // rund wie eine Säule: links Licht, rechts Schatten
    if (g) { g.addColorStop(0, this.dark); g.addColorStop(.2, this.shade); g.addColorStop(.36, this.light); g.addColorStop(.54, this.shade); g.addColorStop(1, this.dark); c.fillStyle = g; c.fill(); }
    else {                                                // geschwungen: der Verlauf muss der Krümmung folgen, darum drei Lagen übereinander
      c.fillStyle = this.dark; c.fill();
      for (const [k0, k1, col] of [[-.72, .56, this.shade], [-.42, -.12, this.light]]) { c.fillStyle = col; c.beginPath(); side(k0, true); back(k1); c.closePath(); c.fill(); }
    }
    if (this.w > 5 && Stream.rough < 3) { c.save(); c.globalAlpha *= .5; c.fillStyle = '#fff'; c.beginPath(); side(-.46, true); for (let i = n; i >= 0; i--) { const q = line[i]; c.lineTo(q[1] + q[2] * (-.46 + .2 * Math.max(0, Math.sin(q[0] * .021 - time * 9 + this.f))), q[0]); } c.closePath(); c.fill(); c.restore(); }
  }
}
