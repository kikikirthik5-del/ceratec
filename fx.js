// Two animations adapted from 21st.dev: "Wave Lines" (balick) and "Text Reveal (Mask)" (soralabs).
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Headings marked data-reveal: each word slides up out of a mask when it scrolls into view.
if (!still) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); }
  }), {rootMargin: '0px 0px -10% 0px'});
  document.querySelectorAll('[data-reveal]').forEach(el => {
    el.setAttribute('aria-label', el.textContent);
    let n = 0;
    el.innerHTML = el.textContent.trim().split(/\s+/).map(w => {
      const s = document.createElement('span'); s.textContent = w; // re-escape the word
      return `<span class="wm" aria-hidden="true"><span style="transition-delay:${n++ * 60}ms">${s.innerHTML}</span></span>`;
    }).join(' ');
    io.observe(el);
  });
}

// canvas[data-waves]: thin lines that ripple and part around the pointer.
document.querySelectorAll('canvas[data-waves]').forEach(canvas => {
  const g = canvas.getContext('2d'), parent = canvas.parentElement, p = {x: 0, y: 0, on: 0, k: 0};
  let w = 0, h = 0, t = 0, last = performance.now();
  function draw() {
    const r = devicePixelRatio || 1, lines = 30, reach = Math.min(w, h) / 4;
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
    g.strokeStyle = getComputedStyle(canvas).color;
    for (let i = 0; i < lines; i++) {
      g.globalAlpha = .1 + .35 * Math.sin(Math.PI * (i + .5) / lines);
      g.beginPath();
      for (let x = -8; x <= w + 8; x += 8) {
        let y = (i + .5) * h / lines + 28 * Math.sin(x * .004 + t * .6 + i * .18) * Math.cos(x * .0017 - t * .35 + i * .07)
          + 10 * Math.sin(x * .011 - t * .9 + i * .33);
        if (p.k > .001) {
          const dx = x - p.x, dy = y - p.y;
          y += Math.sign(dy || 1) * Math.exp(-(dx * dx + dy * dy) / (2 * reach * reach)) * reach * .6 * p.k;
        }
        x === -8 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  new ResizeObserver(() => {
    const r = devicePixelRatio || 1;
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * r; canvas.height = h * r; draw();
  }).observe(canvas);
  if (still) return;
  parent.addEventListener('pointermove', e => {
    const b = canvas.getBoundingClientRect(); p.x = e.clientX - b.left; p.y = e.clientY - b.top; p.on = 1;
  });
  parent.addEventListener('pointerleave', () => { p.on = 0; });
  requestAnimationFrame(function tick(now) {
    const dt = Math.min((now - last) / 1000, .1); last = now; t += dt;
    p.k += (p.on - p.k) * (1 - Math.exp(-dt * 6));
    draw(); requestAnimationFrame(tick);
  });
});
