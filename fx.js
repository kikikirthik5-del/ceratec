// Adapted from 21st.dev "Text Reveal (Mask)" (soralabs).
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
