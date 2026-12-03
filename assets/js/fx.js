(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* 1. Rotador de palavras (digitação) */
  function initRotator() {
    const el = $('#heroRotator');
    if (!el) return;
    const words = String(el.dataset.words || '').split('|').filter(Boolean);
    if (!words.length) return;
    if (reduce) { el.textContent = words[0]; return; }
    let w = 0, i = 0, deleting = false;
    const step = () => {
      const word = words[w];
      i += deleting ? -1 : 1;
      el.textContent = word.slice(0, i);
      let wait = deleting ? 45 : 90;
      if (!deleting && i === word.length) { deleting = true; wait = 1400; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; wait = 350; }
      window.setTimeout(step, wait);
    };
    step();
  }

  /* 2. Títulos revelados palavra por palavra */
  function initSplitHeadings() {
    const heads = $$('.section-head h2');
    if (!heads.length) return;
    heads.forEach((h) => {
      let n = 0;
      Array.from(h.childNodes).forEach((node) => {
        if (node.nodeType === 3) {
          const frag = document.createDocumentFragment();
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'fx-w'; s.style.setProperty('--i', n++); s.textContent = part;
            frag.appendChild(s);
          });
          node.replaceWith(frag);
        } else if (node.nodeType === 1) {
          node.classList.add('fx-w'); node.style.setProperty('--i', n++);
        }
      });
      h.classList.add('fx-split');
    });
    if (reduce || !('IntersectionObserver' in window)) { heads.forEach((h) => h.classList.add('fx-in')); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('fx-in'); io.unobserve(e.target); } });
    }, { threshold: 0.4 });
    heads.forEach((h) => io.observe(h));
  }

  /* 3. Botões magnéticos */
  function initMagnetic() {
    if (reduce || !finePointer) return;
    document.addEventListener('pointermove', (ev) => {
      const btn = ev.target.closest && ev.target.closest('.btn-lg, .btn-primary');
      $$('.fx-mag').forEach((b) => { if (b !== btn) { b.style.translate = ''; b.classList.remove('fx-mag'); } });
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const x = (ev.clientX - (r.left + r.width / 2)) / r.width;
      const y = (ev.clientY - (r.top + r.height / 2)) / r.height;
      btn.classList.add('fx-mag');
      btn.style.translate = `${(x * 10).toFixed(1)}px ${(y * 8).toFixed(1)}px`;
    });
    document.addEventListener('pointerleave', () => {
      $$('.fx-mag').forEach((b) => { b.style.translate = ''; b.classList.remove('fx-mag'); });
    });
  }

  /* 4. Efeito "decodificar" no nome da marca */
  function initScramble() {
    if (reduce) return;
    const el = $('.brand-name');
    if (!el) return;
    const original = el.textContent;
    const glyphs = 'ΛΞΣΔΩ#%&$01';
    let running = false;
    const run = () => {
      if (running) return;
      running = true;
      let frame = 0;
      const total = 18;
      const timer = window.setInterval(() => {
        frame++;
        el.textContent = original.split('').map((ch, i) =>
          i < (frame / total) * original.length ? ch : glyphs[Math.floor(Math.random() * glyphs.length)]
        ).join('');
        if (frame >= total) { window.clearInterval(timer); el.textContent = original; running = false; }
      }, 40);
    };
    const brand = el.closest('.brand') || el;
    brand.addEventListener('mouseenter', run);
    window.setTimeout(run, 600);
  }

  /* 5. Voltar ao topo com progresso */
  function initToTop() {
    const btn = document.createElement('button');
    btn.className = 'fx-top'; btn.type = 'button'; btn.setAttribute('aria-label', 'Voltar ao topo');
    const C = 2 * Math.PI * 22;
    btn.innerHTML = `<svg viewBox="0 0 52 52" aria-hidden="true"><circle class="trk" cx="26" cy="26" r="22"/><circle class="bar" cx="26" cy="26" r="22" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg><span class="arrow">↑</span>`;
    document.body.appendChild(btn);
    const bar = $('.bar', btn);
    let ticking = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      bar.style.strokeDashoffset = String(C * (1 - p));
      btn.classList.toggle('is-on', window.scrollY > 600);
      ticking = false;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));
    update();
  }

  /* 6. Confete de comemoração */
  function initConfetti() {
    if (reduce) return;
    const colors = ['#7FE3FF', '#4FC3FF', '#2E8BFF', '#0B4FD8', '#F6FAFF'];
    window.addEventListener('asteryn:celebrate', () => {
      const canvas = document.createElement('canvas');
      canvas.className = 'fx-confetti';
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = window.innerWidth * dpr; canvas.height = window.innerHeight * dpr;
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      const parts = Array.from({ length: 110 }, () => ({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * 120,
        y: window.innerHeight * 0.7,
        vx: (Math.random() - 0.5) * 14,
        vy: -(8 + Math.random() * 11),
        s: 4 + Math.random() * 5,
        r: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        c: colors[Math.floor(Math.random() * colors.length)]
      }));
      const start = performance.now();
      const frame = (now) => {
        const t = now - start;
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        parts.forEach((p) => {
          p.vy += 0.38; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.vx *= 0.99;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 1 - t / 2200);
          ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
          ctx.restore();
        });
        if (t < 2200) requestAnimationFrame(frame); else canvas.remove();
      };
      requestAnimationFrame(frame);
    });
  }

  function init() {
    initRotator();
    initSplitHeadings();
    initMagnetic();
    initScramble();
    initToTop();
    initConfetti();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
