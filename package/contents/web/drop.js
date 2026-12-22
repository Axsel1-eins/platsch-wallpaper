/* Ein lebendiger Farbtropfen: schaut dem Finger nach, erschrickt und freut sich. Grundlage der Kleckse (blobs.js) und von Tinto (octo.js). */
class Drop {
  constructor(size) { this.r = size; this.x = this.y = 0; this.lift = 0; this.v = 0; this.s = 0; this.sv = 0; this.look = [0, 0]; this.blink = 2; this.awake = 0; this.c = [255, 92, 138]; this.fear = 0; this.time = rand(0, 9); this.joy = 0; }
  hop(v) { if (this.lift < 2) { this.v = v; this.sv -= 4; } this.awake = 0; this.fear = .5; }
  tint(rgb, k) { for (let i = 0; i < 3; i++) this.c[i] = lerp(this.c[i], rgb[i], k); }
  get asleep() { return this.awake > 24; }
  step(dt) {
    this.time += dt; this.awake += dt; this.fear = Math.max(0, this.fear - dt); this.joy = Math.max(0, this.joy - dt);
    this.v -= 1500 * dt; this.lift += this.v * dt; if (this.lift <= 0) { if (this.v < -90) this.sv += Math.min(9, -this.v * .018); this.lift = 0; this.v = 0; }
    this.sv += (-this.s * 260 - this.sv * 9) * dt; this.s = clamp(this.s + this.sv * dt, -.4, .5);          // 0 rund, positiv breit gedrückt
    const p = this.eye || Touch, dx = p.x - this.x, dy = p.y - (this.y - this.r - this.lift), l = Math.hypot(dx, dy) || 1, k = Math.min(1, dt * 9);
    const goal = p.on ? [dx / l * Math.min(1, l / 60), dy / l * Math.min(1, l / 60)] : [Math.sin(this.time * .7) * .6, .2 + .3 * Math.sin(this.time * .43)];
    this.look[0] += (goal[0] - this.look[0]) * k; this.look[1] += (goal[1] - this.look[1]) * k;
    if (p.on && p.still < .1) { if (this.asleep) this.fear = .7; this.awake = 0; if (l < 60 && Math.hypot(p.vx, p.vy) > 700 && !this.lift) this.hop(260); }
    if ((this.blink -= dt) < -.13) this.blink = rand(1.6, 5);
  }
  draw(c) {
    const r = this.r, wide = 1 + this.s * .8 + (this.asleep ? .08 + .03 * Math.sin(this.time * 2) : .015 * Math.sin(this.time * 3)), high = 1 / wide, col = 'rgb(' + this.c.map(Math.round).join() + ')';
    c.save(); c.translate(this.x, this.y - this.lift); c.scale(wide, high);
    c.beginPath(); c.moveTo(0, -r * 2.05); c.bezierCurveTo(r * .3, -r * 1.62, r * 1.02, -r * 1.35, r * 1.05, -r * .62); c.bezierCurveTo(r * 1.08, -r * .06, r * .6, r * .06, 0, r * .06); c.bezierCurveTo(-r * .6, r * .06, -r * 1.08, -r * .06, -r * 1.05, -r * .62); c.bezierCurveTo(-r * 1.02, -r * 1.35, -r * .3, -r * 1.62, 0, -r * 2.05); c.closePath();
    const g = c.createRadialGradient(-r * .35, -r * 1.05, r * .1, 0, -r * .7, r * 1.4); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(20,4,50,.38)');
    c.fillStyle = col; c.fill(); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.2; c.stroke();
    this.face(c); c.restore();
    if (this.asleep) { c.save(); c.fillStyle = 'rgba(255,255,255,.75)'; c.textAlign = 'center'; for (let i = 0; i < 2; i++) { const t = (this.time * .4 + i * .5) % 1; c.globalAlpha = 1 - t; c.font = '800 ' + (9 + t * 7).toFixed(1) + 'px system-ui, sans-serif'; c.fillText('z', this.x + r + 4 + t * 12, this.y - r * 1.6 - t * 20); } c.restore(); }
  }
  face(c) {                                               // Augen, Mund und Wangen; der Ursprung liegt unten in der Mitte
    const r = this.r, lx = this.look[0] * r * .16, ly = this.look[1] * r * .14, shut = this.asleep || this.blink < 0, big = this.fear > 0 ? 1.22 : 1;
    for (const k of [-1, 1]) {
      const x = k * r * .38 + lx, y = -r * .82 + ly;
      if (shut) { c.strokeStyle = '#1c0f3e'; c.lineWidth = r * .1; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - r * .05, r * .2, .25, Math.PI - .25); c.stroke(); continue; }
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, r * .27 * big, r * .32 * big, 0, 0, 7); c.fill();
      c.fillStyle = '#1c0f3e'; c.beginPath(); c.arc(x + this.look[0] * r * .1, y + this.look[1] * r * .12, r * .15 / (this.fear > 0 ? 1.3 : 1), 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + this.look[0] * r * .1 - r * .05, y + this.look[1] * r * .12 - r * .06, r * .05, 0, 7); c.fill();
    }
    c.strokeStyle = c.fillStyle = '#1c0f3e'; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath();
    if (this.fear > 0) { c.ellipse(lx, -r * .36 + ly, r * .1, r * .14, 0, 0, 7); c.fill(); } else if (this.joy > 0) { c.arc(lx, -r * .46 + ly, r * .24, 0, Math.PI); c.fill(); } else { c.arc(lx, -r * .5 + ly, r * .19, .5, Math.PI - .5); c.stroke(); }
    c.fillStyle = 'rgba(255,120,150,.45)'; for (const k of [-1, 1]) { c.beginPath(); c.ellipse(k * r * .72 + lx * .6, -r * .5 + ly * .6, r * .14, r * .09, 0, 0, 7); c.fill(); }
  }
}
