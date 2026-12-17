const c = document.getElementById('c'), x = c.getContext('2d');
const rand = (a, b) => a + Math.random() * (b - a);
let W, H, vines = [], flowers = [], flies = [];

// Point on a curved stem (quadratic Bezier)
const at = (v, t) => [0, 1].map(i =>
  (1-t)**2 * v[0][i] + 2*(1-t)*t * v[1][i] + t*t * v[2][i]);

function addFlower(px, py, r, delay) {
  flowers.push({ px, py, r, born: performance.now() + delay,
    n: Math.random() < .5 ? 5 : 6, rot: rand(0, 6.3), phase: rand(0, 6.3) });
}

function build() {
  const d = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  c.width = W * d; c.height = H * d;
  x.setTransform(d, 0, 0, d, 0, 0);
  vines = []; flowers = [];
  const s = Math.min(W, H) / 700;
  const base = [W / 2, H + 20];
  [[.14,.42],[.3,.2],[.5,.33],[.7,.16],[.87,.45]].forEach(([fx, fy], i) => {
    const end = [W*fx, H*fy];
    const v = [base, [W*(.5+(fx-.5)*.25), H*(fy+.12)], end];
    vines.push(v);
    addFlower(...end, 46*s + 8, 600 + i*350);
    [.55, .76].forEach((t, j) => {
      const [bx, by] = at(v, t);
      addFlower(bx + (j ? -34 : 34)*s, by - 14*s, 28*s + 6, 1200 + i*300 + j*400);
    });
  });
  flies = Array.from({ length: 45 }, () =>
    ({ px: rand(0, W), py: rand(0, H), p: rand(0, 6.3), r: rand(.6, 2) }));
}

function leaf(px, py, angle, len) {
  x.save(); x.translate(px, py); x.rotate(angle);
  const g = x.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, '#0f3b2e'); g.addColorStop(1, '#2f8f63');
  x.fillStyle = g; x.shadowColor = '#2f8f63'; x.shadowBlur = 8;
  x.beginPath(); x.moveTo(0, 0);
  x.quadraticCurveTo(len*.5, -len*.42, len, 0);
  x.quadraticCurveTo(len*.5, len*.42, 0, 0);
  x.fill(); x.restore();
}

function flower(f, now) {
  let k = Math.min(Math.max((now - f.born) / 1800, 0), 1);
  const open = 1 - (1 - k)**3;          // smooth bloom
  const pulse = .5 + .5 * Math.sin(now/900 + f.phase);
  const r = f.r * (.25 + .75 * open);
  x.save(); x.translate(f.px, f.py);

  // soft halo
  x.globalCompositeOperation = 'lighter';
  const h = x.createRadialGradient(0, 0, 0, 0, 0, r*2.6);
  h.addColorStop(0, `rgba(170,200,255,${.22 + .12*pulse})`);
  h.addColorStop(1, 'rgba(170,200,255,0)');
  x.fillStyle = h; x.beginPath(); x.arc(0, 0, r*2.6, 0, 7); x.fill();
  x.globalCompositeOperation = 'source-over';

  x.rotate(f.rot + (1 - open) * 1.2);
  const w = r * (.12 + .26 * open);     // petals widen as they open
  x.shadowColor = '#dce9ff'; x.shadowBlur = 14 + 14*pulse;
  for (let i = 0; i < f.n; i++) {
    x.rotate(Math.PI * 2 / f.n);
    const g = x.createLinearGradient(0, 0, r, 0);
    g.addColorStop(0, '#fff3b8'); g.addColorStop(.35, '#ffffff'); g.addColorStop(1, '#e4ecff');
    x.fillStyle = g;
    x.beginPath(); x.moveTo(0, 0);
    x.bezierCurveTo(r*.3, -w, r*.85, -w*1.2, r, 0);
    x.bezierCurveTo(r*.85, w*1.2, r*.3, w, 0, 0);
    x.fill();
  }
  x.shadowColor = '#ffd45c'; x.fillStyle = '#ffd45c';
  x.beginPath(); x.arc(0, 0, r*.11, 0, 7); x.fill();
  x.restore();
}

function draw(now) {
  const bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#040a18'); bg.addColorStop(1, '#0d2440');
  x.shadowBlur = 0; x.fillStyle = bg; x.fillRect(0, 0, W, H);

  vines.forEach((v, i) => {
    x.strokeStyle = '#1f6148'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(...v[0]); x.quadraticCurveTo(...v[1], ...v[2]); x.stroke();
    [.3, .45, .65, .86].forEach((t, j) => {
      const sway = Math.sin(now/1400 + i + j) * .06;
      leaf(...at(v, t), (j % 2 ? -.35 : -2.8) + sway, Math.min(W, H) * .085);
    });
  });
  // short stalks to the side blossoms
  let n = 0;
  vines.forEach(v => { n++; [.55, .76].forEach(t => {
    x.strokeStyle = '#1f6148'; x.lineWidth = 2;
    const f = flowers[n++];
    x.beginPath(); x.moveTo(...at(v, t)); x.lineTo(f.px, f.py); x.stroke();
  }); });

  flowers.forEach(f => { if (now >= f.born) flower(f, now); });

  flies.forEach(p => {
    const px = p.px + Math.sin(now/2300 + p.p) * 25;
    const py = p.py + Math.cos(now/1900 + p.p) * 18;
    x.globalAlpha = .25 + .75 * Math.abs(Math.sin(now/1100 + p.p));
    x.fillStyle = x.shadowColor = '#ffe9a3'; x.shadowBlur = 10;
    x.beginPath(); x.arc(px, py, p.r, 0, 7); x.fill();
  });
  x.globalAlpha = 1;
  requestAnimationFrame(draw);
}

c.addEventListener('pointerdown', e => {
  addFlower(e.clientX, e.clientY, rand(24, 48), 0);
  if (flowers.length > 45) flowers.splice(15, 1); // keep the original 15
});
addEventListener('resize', build);
build();
requestAnimationFrame(draw);
