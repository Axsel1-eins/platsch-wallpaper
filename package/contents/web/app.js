/* =====================================================================
   ABLAUF  –  Bildschleife, Größe, Einstellungen, Verbindung zu Plasma
   Plasma ruft window.Platsch auf (siehe ../ui/main.qml). Im Browser geht
   es auch ohne: Maus und Klick wirken direkt, Einstellungen über die
   Adresse, zum Beispiel index.html?fill=60&jets=4&mix=80
   ===================================================================== */
const back = document.createElement('canvas'); let motes = [];

function resize() {
  const w = window.innerWidth, h = window.innerHeight; if (!w || !h) return;
  const zoom = view.zoom = Math.max(1, Math.sqrt(w * h / (1920 * 1080)));      // auf großen Bildschirmen wird die Szene größer statt teurer
  view.cw = w / zoom; view.ch = h / zoom;
  Acts.reset(); sharpen();
}
function sharpen() {                                      // Auflösung der Zeichenfläche, auf schwachen Geräten gröber
  const q = Math.min(Pace.sharp, devicePixelRatio), W = Math.round(window.innerWidth * q), H = Math.round(window.innerHeight * q); view.dpr = W / view.cw;
  canvas.width = W; canvas.height = H; sky(W, H);
}
function sky(w, h) {                                      // Nachthimmel aus dem Spiel
  back.width = w; back.height = h; const c = back.getContext('2d'), u = w / view.cw; let seed = 4711;
  const rnd = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let g = c.createLinearGradient(0, 0, w * .25, h); g.addColorStop(0, '#3a1a72'); g.addColorStop(.45, '#24134f'); g.addColorStop(1, '#0b0f30'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  g = c.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .42, Math.max(w, h) * .5); g.addColorStop(0, 'rgba(112,72,205,.30)'); g.addColorStop(1, 'rgba(112,72,205,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) { const x = rnd() * w, y = rnd() * h, r = (.5 + rnd() * 1.1) * u; c.fillStyle = 'rgba(214,204,255,' + (.10 + rnd() * .28) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  motes = Array.from({ length: 24 }, () => ({ x: rnd(), y: rnd(), r: 1 + rnd() * 2, f: rnd() * 6.28, v: .4 + rnd() * .7 }));
}
function draw() {
  const c = ctx, t = Scene.time; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.drawImage(back, 0, 0); c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  for (const m of motes) { const y = ((m.y - t * .006 * m.v) % 1 + 1) % 1; c.fillStyle = 'rgba(205,190,255,' + (.10 + .09 * Math.sin(t * m.v + m.f)) + ')'; c.beginPath(); c.arc((m.x + .01 * Math.sin(t * .3 * m.v + m.f)) * view.cw, y * view.ch, m.r * 1.6, 0, 7); c.fill(); }
  Scene.draw(c);
}

let acc = 0, last = 0, due = 0, paused = false, handle = 0;
function advance(dt) {
  Scene.time += dt; acc += dt; Touch.step(dt); Pool.step(dt);
  for (; acc >= DT; acc -= DT) Scene.step();
  draw();
}
function frame(now) {
  handle = requestAnimationFrame(frame);
  if (now < due - 1) return;                              // Bildrate begrenzen, im Mittel genau
  due = Math.max(due + 1000 / Pace.fps, now - 1000 / Pace.fps);
  const gap = now - last, dt = clamp(gap / 1000, 0, .05), t0 = performance.now(); last = now; advance(dt);
  Acts.gap += (Math.min(gap, 200) - Acts.gap) * .05;
  const ms = performance.now() - t0; Platsch.ms += (ms - Platsch.ms) * .05; if (Pace.note(ms, gap)) sharpen();
}

const Platsch = window.Platsch = {
  ms: 0,                                                  // Rechenzeit je Bild im Mittel
  set(o) {
    const num = (k, a, b) => { const v = Number(o[k]); if (o[k] !== undefined && Number.isFinite(v)) Opts[k] = clamp(Math.round(v), a, b); }, yes = k => { if (o[k] !== undefined) Opts[k] = o[k] === true || o[k] === 'true' || o[k] === '1'; };
    const jets = Opts.jets;
    num('fps', 20, 144); num('fill', 10, 90); num('jets', 0, Infinity); num('mix', 0, 100); yes('blobs'); yes('octo'); yes('mouse');
    if (o.quality !== undefined) { const q = clamp(Number(o.quality) | 0, 0, 3); if (q !== Pace.least || !this.ready) { Pace.start(q); if (this.ready) sharpen(); } this.ready = true; }
    if (Opts.jets < jets && Pace.full > Pace.least) { Pace.start(Pace.least); sharpen(); }      // weniger Strahlen: wieder fein rechnen
    if (!Opts.blobs) { Tinto.drop(); Blobs.list = []; Blobs.sync(); } if (!Opts.octo) Tinto.leave(); if (!Opts.mouse) this.leave();
  },
  pause(on) { if (on === paused) return; paused = on; cancelAnimationFrame(handle); if (!on) { last = performance.now(); due = 0; Acts.gap = 16; Pace.rest(); handle = requestAnimationFrame(frame); } },
  move(x, y) { if (!Opts.mouse || paused) return; x /= view.zoom; y /= view.zoom; Touch.move(x, y); Scene.move(x, y); },
  down(x, y) { if (!Opts.mouse || paused) return; Scene.down(x / view.zoom, y / view.zoom); },
  leave() { Touch.lift(); Scene.last = null; }
};

addEventListener('pointermove', e => Platsch.move(e.clientX, e.clientY), { passive: true });
addEventListener('pointerdown', e => { if (!e.button) Platsch.down(e.clientX, e.clientY); }, { passive: true });
document.addEventListener('pointerleave', () => Platsch.leave());
addEventListener('resize', resize);

Platsch.set({ quality: 0, ...Object.fromEntries(new URLSearchParams(location.search)) });
resize();
last = performance.now(); handle = requestAnimationFrame(frame);
