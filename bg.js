/* =========================================================
   ASTERYN · Fundo vivo do site inteiro
   Estrelas, bolhas e ícones de guilda/jogo (escudo, coroa, mira,
   espadas, granada, caveira, troféu...) flutuando atrás de tudo.
   Reage ao mouse e ao dedo (afasta, gira, acende) e explode no clique.
   ========================================================= */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  /* ---------- ícones (viewBox 24x24, só contorno) ---------- */
  const ICON_PATHS = {
    shield: 'M12 2 L20 5 V11 C20 16 16.5 20 12 22 C7.5 20 4 16 4 11 V5 Z M12 7 V16',
    star: 'M12 2 L14.9 8.6 L22 9.3 L16.6 14 L18.2 21 L12 17.3 L5.8 21 L7.4 14 L2 9.3 L9.1 8.6 Z',
    crown: 'M3 18 L2 7 L8 12 L12 5 L16 12 L22 7 L21 18 Z M3 21 H21',
    crosshair: 'M4 12 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M12 1 V8 M12 16 V23 M1 12 H8 M16 12 H23 M11 12 h2',
    swords: 'M4 4 L15 15 M20 4 L9 15 M3 16 L8 21 M21 16 L16 21 M6 14 L10 18 M18 14 L14 18',
    grenade: 'M7 14 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 M11 8 V5 H16 V8 M16 5 L20 3 M10 12 L16 16',
    skull: 'M5 11 a7 7 0 0 1 14 0 v3 l-2 1.5 V19 H7 V15.5 L5 14 Z M8.5 11.5 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M12.5 11.5 a1.5 1.5 0 1 0 3 0 a1.5 1.5 0 1 0 -3 0 M10 19 V16 M14 19 V16',
    trophy: 'M7 3 H17 V9 a5 5 0 0 1 -10 0 Z M7 5 H4 a3 3 0 0 0 3 5 M17 5 H20 a3 3 0 0 1 -3 5 M12 14 V18 M8 21 H16 M9 18 H15',
    bolt: 'M13 2 L4 14 H11 L10 22 L20 9 H13 Z',
    medkit: 'M9 3 H15 V9 H21 V15 H15 V21 H9 V15 H3 V9 H9 Z',
    hexagon: 'M12 2 L21 7 V17 L12 22 L3 17 V7 Z M12 8 L16 10.5 V14.5 L12 17 L8 14.5 V10.5 Z',
    diamond: 'M12 2 L21 12 L12 22 L3 12 Z M3 12 H21 M8 7 L12 22 L16 7',
    parachute: 'M3 11 a9 9 0 0 1 18 0 Z M3 11 L12 21 M21 11 L12 21 M12 2 V21 M8 11 L12 21 M16 11 L12 21',
    rocket: 'M12 2 C16 5 17 10 15 15 H9 C7 10 8 5 12 2 Z M9 15 L6 19 L10 18 M15 15 L18 19 L14 18 M12 8 a1.5 1.5 0 1 0 0.01 0',
    flag: 'M5 22 V3 M5 4 H18 L15 8 L18 12 H5'
  };
  const ICON_KEYS = Object.keys(ICON_PATHS);
  const PATHS = {};
  ICON_KEYS.forEach((k) => { PATHS[k] = new Path2D(ICON_PATHS[k]); });

  const COLORS = ['127,227,255', '46,139,255', '170,205,255', '127,227,255', '255,217,90'];
  const GOLD_ICONS = ['crown', 'trophy', 'star'];

  /* ---------- canvas fixo atrás do conteúdo ---------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'bg-world';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let W = 0, H = 0, dpr = 1;
  let items = [];   /* ícones */
  let stars = [];   /* estrelinhas piscando */
  let bubbles = []; /* bolinhas */
  let fx = [];      /* explosões e rastro */
  let shooters = [];
  let running = true;
  let scrollY = window.scrollY;
  const ptr = { x: -9999, y: -9999, on: false, power: 0, lx: -9999, ly: -9999 };
  const touchLike = window.matchMedia('(pointer: coarse)').matches;

  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function makeItem(spread) {
    const key = pick(ICON_KEYS);
    const gold = GOLD_ICONS.includes(key) && Math.random() < 0.5;
    const depth = rnd(0.35, 1.15);
    return {
      key,
      x: rnd(0, W),
      y: spread ? rnd(0, H) : H + 60,
      size: rnd(22, 48) * depth,
      depth,
      rot: rnd(0, Math.PI * 2),
      vr: rnd(-0.004, 0.004),
      vx: rnd(-0.12, 0.12),
      vy: -rnd(0.06, 0.3) * depth,
      wob: rnd(0, Math.PI * 2),
      color: gold ? '255,217,90' : pick(COLORS.slice(0, 4)),
      a: rnd(0.3, 0.55),
      glow: 0
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, touchLike ? 1.5 : 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const area = W * H;
    const nItems = Math.min(40, Math.max(14, Math.round(area / 42000)));
    const nStars = Math.min(120, Math.max(40, Math.round(area / 14000)));
    const nBubbles = Math.min(26, Math.max(10, Math.round(area / 70000)));
    items = Array.from({ length: nItems }, () => makeItem(true));
    stars = Array.from({ length: nStars }, () => ({
      x: rnd(0, W), y: rnd(0, H), r: rnd(0.5, 1.7), depth: rnd(0.1, 0.9),
      tw: rnd(0, Math.PI * 2), sp: rnd(0.01, 0.045), spark: Math.random() < 0.16
    }));
    bubbles = Array.from({ length: nBubbles }, () => ({
      x: rnd(0, W), y: rnd(0, H), r: rnd(4, 20), depth: rnd(0.3, 1),
      vy: -rnd(0.1, 0.4), vx: rnd(-0.1, 0.1), ph: rnd(0, 6.28), a: rnd(0.08, 0.2)
    }));
  }

  /* ---------- formas auxiliares ---------- */
  function sparkle(x, y, r, alpha, color) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgb(${color})`;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 2.6);
    ctx.quadraticCurveTo(x, y, x + r * 2.6, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 2.6);
    ctx.quadraticCurveTo(x, y, x - r * 2.6, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 2.6);
    ctx.fill();
  }

  function burst(x, y) {
    for (let i = 0; i < 16; i += 1) {
      const ang = (i / 16) * Math.PI * 2 + rnd(-0.2, 0.2);
      const sp = rnd(1.5, 4.5);
      fx.push({
        t: 'p', x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: 1, s: rnd(1.2, 3), color: pick(COLORS), star: Math.random() < 0.5
      });
    }
    fx.push({ t: 'ring', x, y, r: 6, life: 1 });
    /* chuva de ícones rápidos */
    for (let i = 0; i < 3; i += 1) {
      const ang = rnd(0, Math.PI * 2);
      const sp = rnd(2, 4);
      fx.push({
        t: 'icon', key: pick(ICON_KEYS), x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
        rot: rnd(0, 6), vr: rnd(-0.12, 0.12), size: rnd(16, 26), life: 1, color: pick(COLORS)
      });
    }
    if (fx.length > 220) fx.splice(0, fx.length - 220);
  }

  function shoot() {
    const fromLeft = Math.random() < 0.5;
    shooters.push({
      x: fromLeft ? rnd(-50, W * 0.5) : rnd(W * 0.5, W + 50),
      y: rnd(-30, H * 0.4),
      vx: (fromLeft ? 1 : -1) * rnd(7, 11), vy: rnd(3, 6), life: 1
    });
  }

  /* ---------- ponteiro (mouse e dedo) ---------- */
  function setPtr(x, y) {
    ptr.x = x; ptr.y = y; ptr.on = true;
    const moved = Math.hypot(x - ptr.lx, y - ptr.ly);
    if (moved > 14) {
      ptr.lx = x; ptr.ly = y;
      fx.push({
        t: 'p', x, y, vx: rnd(-0.6, 0.6), vy: rnd(-0.6, 0.6) - 0.2, life: 0.9,
        s: rnd(1, 2.2), color: pick(COLORS), star: Math.random() < 0.6
      });
    }
  }
  window.addEventListener('pointermove', (e) => setPtr(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => { const t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY); }, { passive: true });
  window.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) { setPtr(t.clientX, t.clientY); burst(t.clientX, t.clientY); } }, { passive: true });
  window.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') { setPtr(e.clientX, e.clientY); burst(e.clientX, e.clientY); } }, { passive: true });
  const leave = () => { ptr.on = false; };
  document.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);
  window.addEventListener('touchend', () => window.setTimeout(leave, 700), { passive: true });
  window.addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    running = !document.hidden;
    if (running) requestAnimationFrame(frame);
  });

  /* ---------- desenho ---------- */
  function drawIcon(key, x, y, size, rot, color, alpha, glow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const k = size / 24;
    ctx.scale(k, k);
    ctx.translate(-12, -12);
    ctx.lineWidth = 1.5 / k * (1 + glow * 0.5);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(${color},${Math.min(1, alpha)})`;
    if (glow > 0.05) { ctx.shadowColor = `rgba(${color},0.9)`; ctx.shadowBlur = 14 * glow; }
    ctx.stroke(PATHS[key]);
    if (glow > 0.25) { ctx.fillStyle = `rgba(${color},${0.08 * glow})`; ctx.fill(PATHS[key]); }
    ctx.restore();
  }

  let tick = 0;
  function frame() {
    if (!running) return;
    tick += 1;
    ctx.clearRect(0, 0, W, H);
    ptr.power += ((ptr.on ? 1 : 0) - ptr.power) * 0.1;
    const R = touchLike ? 150 : 190;

    /* estrelinhas */
    for (const s of stars) {
      s.tw += s.sp;
      const a = 0.25 + (Math.sin(s.tw) + 1) * 0.3;
      let y = (s.y - scrollY * s.depth * 0.25) % H; if (y < 0) y += H;
      let near = 0;
      if (ptr.power > 0.02) near = Math.max(0, 1 - Math.hypot(s.x - ptr.x, y - ptr.y) / R) * ptr.power;
      if (s.spark || near > 0.3) sparkle(s.x, y, s.r + near * 1.2, Math.min(1, a + near * 0.5), '200,240,255');
      else { ctx.globalAlpha = a; ctx.fillStyle = '#BFE8FF'; ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, 6.283); ctx.fill(); }
    }

    /* bolhas */
    for (const b of bubbles) {
      b.ph += 0.01;
      b.x += b.vx + Math.sin(b.ph) * 0.2;
      b.y += b.vy;
      if (ptr.power > 0.02) {
        const dx = b.x - ptr.x, dy = b.y - ptr.y, d = Math.hypot(dx, dy);
        if (d < R && d > 1) { const f = (1 - d / R) * 1.8 * ptr.power; b.x += (dx / d) * f; b.y += (dy / d) * f; }
      }
      if (b.y < -30) { b.y = H + 30; b.x = rnd(0, W); }
      if (b.x < -30) b.x = W + 30; else if (b.x > W + 30) b.x = -30;
      const py = b.y - scrollY * b.depth * 0.18;
      let yy = py % (H + 60); if (yy < -30) yy += H + 60;
      ctx.globalAlpha = b.a;
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgb(127,227,255)';
      ctx.beginPath(); ctx.arc(b.x, yy, b.r, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = b.a * 0.7;
      ctx.beginPath(); ctx.arc(b.x - b.r * 0.35, yy - b.r * 0.35, b.r * 0.2, 0, 6.283); ctx.fillStyle = 'rgb(200,240,255)'; ctx.fill();
    }

    /* ícones de guilda e jogo */
    for (const it of items) {
      it.wob += 0.012;
      it.rot += it.vr;
      it.x += it.vx + Math.sin(it.wob) * 0.18;
      it.y += it.vy;

      let target = 0;
      if (ptr.power > 0.02) {
        const dx = it.x - ptr.x;
        const dy = ((((it.y - scrollY * it.depth * 0.3) % (H + 120)) + (H + 120)) % (H + 120) - 60) - ptr.y;
        const d = Math.hypot(dx, dy);
        if (d < R && d > 1) {
          const k = (1 - d / R) * ptr.power;
          it.x += (dx / d) * k * 2.4 + (-dy / d) * k * 1.4;   /* afasta e faz girar em volta */
          it.y += (dy / d) * k * 2.4 + (dx / d) * k * 1.4;
          it.rot += k * 0.08;
          target = k;
        }
      }
      it.glow += (target - it.glow) * 0.12;

      if (it.y < -60) { Object.assign(it, makeItem(false)); }
      if (it.x < -60) it.x = W + 60; else if (it.x > W + 60) it.x = -60;
      const drawY = ((it.y - scrollY * it.depth * 0.3) % (H + 120) + (H + 120)) % (H + 120) - 60;
      const twinkle = 0.85 + Math.sin(tick * 0.02 + it.wob) * 0.15;
      ctx.globalAlpha = 1;
      drawIcon(it.key, it.x, drawY, it.size * (1 + it.glow * 0.35), it.rot, it.color, (it.a + it.glow * 0.55) * twinkle, it.glow);
    }

    /* estrelas cadentes */
    if (Math.random() < 0.004 && shooters.length < 2) shoot();
    for (let i = shooters.length - 1; i >= 0; i -= 1) {
      const s = shooters[i];
      s.x += s.vx; s.y += s.vy; s.life -= 0.012;
      if (s.life <= 0) { shooters.splice(i, 1); continue; }
      const g = ctx.createLinearGradient(s.x, s.y, s.x - s.vx * 9, s.y - s.vy * 9);
      g.addColorStop(0, `rgba(220,245,255,${s.life})`);
      g.addColorStop(1, 'rgba(127,227,255,0)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 9, s.y - s.vy * 9); ctx.stroke();
    }

    /* rastro e explosões */
    for (let i = fx.length - 1; i >= 0; i -= 1) {
      const p = fx[i];
      if (p.t === 'ring') {
        p.r += 5; p.life -= 0.035;
        if (p.life <= 0) { fx.splice(i, 1); continue; }
        ctx.globalAlpha = p.life * 0.6; ctx.lineWidth = 2; ctx.strokeStyle = 'rgb(127,227,255)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke();
        continue;
      }
      p.x += p.vx; p.y += p.vy;
      if (p.t === 'icon') { p.vy += 0.06; p.rot += p.vr; p.life -= 0.016; }
      else { p.vx *= 0.97; p.vy *= 0.97; p.life -= 0.022; }
      if (p.life <= 0) { fx.splice(i, 1); continue; }
      if (p.t === 'icon') drawIcon(p.key, p.x, p.y, p.size, p.rot, p.color, p.life * 0.9, p.life);
      else if (p.star) sparkle(p.x, p.y, p.s, p.life, p.color);
      else { ctx.globalAlpha = p.life; ctx.fillStyle = `rgb(${p.color})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.283); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    requestAnimationFrame(frame);
  }

  /* ---------- satélites girando em volta do A grande ---------- */
  function initEmblemSats() {
    const emblem = document.querySelector('.hero-visual .emblem');
    if (!emblem) return;
    const wrap = document.createElement('div');
    wrap.className = 'emblem-sats';
    wrap.setAttribute('aria-hidden', 'true');
    const keys = ['crosshair', 'shield', 'star', 'crown', 'swords', 'bolt'];
    wrap.innerHTML = keys.map((k, i) => (
      `<span class="sat" style="--i:${i};--n:${keys.length}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON_PATHS[k]}"/></svg></span>`
    )).join('');
    emblem.appendChild(wrap);
  }

  function start() {
    resize();
    initEmblemSats();
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
