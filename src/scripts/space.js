// Lightweight space engine (bundled by Astro as a module):
// one starfield canvas (warp streaks on scroll + shooting stars), a small black-hole particle canvas
// (only while visible), a pre-rendered galaxy (rotated by CSS), rotating headline word,
// reveal-on-scroll, publication filters and BibTeX copy.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DPR = Math.min(devicePixelRatio || 1, 1.5);
const qs = (s, r = document) => r.querySelector(s);
const qsa = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- starfield ---------- */
const c = qs('#stars');
if (c) {
  const x = c.getContext('2d');
  let W, H, stars = [], meteors = [], vel = 0, lastY = scrollY, mx = 0, running = true, nextMeteor = 1500;
  const COLORS = ['200,215,255', '200,215,255', '200,215,255', '255,174,99', '199,146,255'];
  const resize = () => {
    W = c.width = Math.round(innerWidth * DPR);
    H = c.height = Math.round(innerHeight * DPR);
    const n = Math.min(260, Math.round((innerWidth * innerHeight) / 8000));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * W, y: Math.random() * H, z: Math.random() * 2.4 + 0.5,
      p: Math.random() * 6.28, col: COLORS[(Math.random() * COLORS.length) | 0], big: Math.random() < 0.08,
    }));
  };
  const spawnMeteor = () => {
    const a = ((155 + Math.random() * 20) * Math.PI) / 180, sp = (9 + Math.random() * 7) * DPR;
    meteors.push({ x: Math.random() * W * 0.9 + W * 0.1, y: Math.random() * H * 0.45, dx: Math.cos(a) * sp, dy: Math.sin(a) * sp, life: 1, len: (90 + Math.random() * 90) * DPR });
  };
  const frame = (t) => {
    if (!running) return;
    const dy = scrollY - lastY; lastY = scrollY;
    vel += (dy - vel) * 0.14; // smoothed scroll velocity
    const v = Math.max(-60, Math.min(60, vel)) * DPR, av = Math.abs(v);
    x.clearRect(0, 0, W, H);
    for (const s of stars) {
      const k = s.z / 2.9, tw = 0.5 + 0.5 * Math.sin((t / 1100) * k + s.p);
      let py = (s.y - scrollY * k * 0.45 * DPR) % H; if (py < 0) py += H;
      const px = (s.x + mx * s.z * 10 * DPR + W) % W, a = (0.3 + k * 0.7) * (0.55 + 0.45 * tw);
      if (av > 4) { // warp: stretch stars along the scroll direction
        const L = av * k;
        x.strokeStyle = `rgba(${s.col},${Math.min(1, a + av / 160)})`; x.lineWidth = Math.max(1, s.z * 0.7 * DPR);
        x.beginPath(); x.moveTo(px, py); x.lineTo(px, py - Math.sign(v) * L); x.stroke();
      } else {
        x.fillStyle = `rgba(${s.col},${a.toFixed(2)})`;
        const r = s.z * 0.75 * DPR; x.fillRect(px, py, r, r);
        if (s.big) { x.fillRect(px - r * 2, py + r / 2 - 0.5, r * 5, 1); x.fillRect(px + r / 2 - 0.5, py - r * 2, 1, r * 5); }
      }
    }
    if (!reduce) {
      if (t > nextMeteor) { spawnMeteor(); nextMeteor = t + 2500 + Math.random() * 4500; }
      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i]; m.x += m.dx; m.y += m.dy; m.life -= 0.016;
        if (m.life <= 0) { meteors.splice(i, 1); continue; }
        const d = Math.hypot(m.dx, m.dy), ex = m.x - (m.dx / d) * m.len, ey = m.y - (m.dy / d) * m.len;
        const g = x.createLinearGradient(m.x, m.y, ex, ey);
        g.addColorStop(0, `rgba(255,255,255,${m.life})`); g.addColorStop(1, 'rgba(157,184,255,0)');
        x.strokeStyle = g; x.lineWidth = 1.6 * DPR; x.beginPath(); x.moveTo(m.x, m.y); x.lineTo(ex, ey); x.stroke();
      }
    }
    requestAnimationFrame(frame);
  };
  resize();
  addEventListener('resize', resize);
  addEventListener('mousemove', (e) => { mx = e.clientX / innerWidth - 0.5; }, { passive: true });
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) requestAnimationFrame(frame); });
  requestAnimationFrame(frame);
}

/* ---------- rotating headline word ---------- */
const sw = qs('.swap');
if (sw && !reduce) {
  const words = JSON.parse(sw.dataset.words); let i = 0;
  setInterval(() => {
    sw.classList.add('out');
    setTimeout(() => { i = (i + 1) % words.length; sw.textContent = words[i]; sw.classList.remove('out'); }, 360);
  }, 2600);
}

/* ---------- reveal + card spotlight ---------- */
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.1 });
qsa('.reveal').forEach((el) => io.observe(el));
qsa('.card').forEach((el) => el.addEventListener('pointermove', (e) => {
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px');
}, { passive: true }));

/* ---------- mobile menu ---------- */
const nav = qs('header.nav'), burger = qs('.burger');
if (burger) burger.addEventListener('click', () => { const o = nav.classList.toggle('open'); burger.setAttribute('aria-expanded', String(o)); });

/* ---------- publication filters (choice kept in the URL as ?show=) ---------- */
const fbtns = qsa('.filters button');
if (fbtns.length) {
  const apply = (f, push) => {
    if (!fbtns.some((b) => b.dataset.f === f)) f = 'all';
    fbtns.forEach((o) => { o.classList.toggle('on', o.dataset.f === f); o.setAttribute('aria-pressed', String(o.dataset.f === f)); });
    qsa('.pub').forEach((p) => { p.style.display = f === 'all' || p.dataset.k.split(' ').includes(f) ? '' : 'none'; });
    qsa('.group-title').forEach((g) => {
      let n = g.nextElementSibling, any = false;
      while (n && n.classList.contains('pub')) { if (n.style.display !== 'none') any = true; n = n.nextElementSibling; }
      g.style.display = any ? '' : 'none';
    });
    if (push) { const u = new URL(location.href); if (f === 'all') u.searchParams.delete('show'); else u.searchParams.set('show', f); history.replaceState(history.state, '', u); }
  };
  fbtns.forEach((b) => b.addEventListener('click', () => apply(b.dataset.f, true)));
  apply(new URL(location.href).searchParams.get('show') || 'all', false);
}

/* ---------- copy BibTeX ---------- */
document.addEventListener('click', (e) => {
  const btn = e.target.closest && e.target.closest('[data-copy]');
  if (!btn) return;
  const code = btn.closest('.bibtex')?.querySelector('code');
  if (!code) return;
  navigator.clipboard?.writeText(code.textContent).then(() => {
    const t = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = t; }, 1600);
  });
});

/* ---------- black hole (particles, only while on screen) ---------- */
const bh = qs('#bh');
if (bh) {
  const g = bh.getContext('2d'); let bw, bhh, ps = [], on = false, cx, cy;
  const fit = () => { const r = bh.getBoundingClientRect(); bw = bh.width = r.width; bhh = bh.height = r.height; cx = bw * (innerWidth < 860 ? 0.62 : 0.68); cy = bhh / 2; };
  const mk = (init) => {
    const a = (Math.random() - 0.5) * 1.5, R = bw * (0.5 + Math.random() * 0.12);
    return { a, r: init ? Math.random() * R : R, hue: Math.random() < 0.3 ? '255,174,99' : '200,220,255' };
  };
  fit(); ps = Array.from({ length: 70 }, () => mk(true)); addEventListener('resize', fit);
  const loop = () => {
    if (!on) return;
    g.clearRect(0, 0, bw, bhh);
    for (const p of ps) {
      p.r -= 1.2 + (1 - p.r / (bw * 0.6)) * 9; p.a *= 0.992; // accelerate and bend toward the hole
      if (p.r < 22) { Object.assign(p, mk(false)); continue; }
      const px = cx - Math.cos(p.a) * p.r, py = cy + Math.sin(p.a) * p.r * 0.55;
      const tail = p.r + 26 + (1 - p.r / (bw * 0.6)) * 60;
      const qx = cx - Math.cos(p.a) * tail, qy = cy + Math.sin(p.a) * tail * 0.55;
      const al = Math.min(1, (bw * 0.6 - p.r) / 200 + 0.25);
      g.strokeStyle = `rgba(${p.hue},${al.toFixed(2)})`; g.lineWidth = 1; g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke();
    }
    requestAnimationFrame(loop);
  };
  new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(loop); } else if (!v) on = false; }).observe(bh);
}

/* ---------- galaxy (rendered once, rotated by CSS) ---------- */
const gx = qs('#galaxy-canvas');
if (gx) {
  const S = 900; gx.width = gx.height = S;
  const g = gx.getContext('2d'); g.translate(S / 2, S / 2);
  const rg = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.22);
  rg.addColorStop(0, 'rgba(255,236,190,.95)'); rg.addColorStop(0.25, 'rgba(255,174,99,.45)'); rg.addColorStop(1, 'rgba(255,174,99,0)');
  g.fillStyle = rg; g.beginPath(); g.arc(0, 0, S * 0.22, 0, 6.3); g.fill();
  const rnd = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  for (let i = 0; i < 9000; i++) {
    const arm = i % 2, r = Math.pow(Math.random(), 1.55) * S * 0.46;
    const th = (r / (S * 0.46)) * 6.2 + arm * Math.PI + rnd() * (0.5 - (r / S) * 0.5);
    const px = Math.cos(th) * r + rnd() * 16, py = Math.sin(th) * r + rnd() * 16, t = r / (S * 0.46);
    const col = t < 0.25 ? '255,225,170' : t < 0.6 ? (Math.random() < 0.5 ? '199,146,255' : '157,184,255') : '120,150,255';
    g.fillStyle = `rgba(${col},${((0.15 + Math.random() * 0.6) * (1 - t * 0.6)).toFixed(3)})`;
    const s = Math.random() < 0.04 ? 2.2 : 1.1; g.fillRect(px, py, s, s);
  }
}
