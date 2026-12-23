// Shared runtime for project pages (_layouts/project.html):
// 1. Lazy-load, play-in-view, and pause-offscreen video[data-src] clips (respecting reduced motion).
// 2. Delegated tab switching for figures with [data-set] and role="tablist" buttons.
(() => {
  const clips = document.querySelectorAll("video[data-src]");
  if (clips.length) {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const play = v => {
      if (!v.src) v.src = v.dataset.src;
      if (!still) v.play().catch(e => { if (e && e.name === "NotAllowedError") v.controls = true; });
    };
    if (still) clips.forEach(v => { v.controls = true; v.preload = "metadata"; });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) play(e.target);
        else if (e.target.src) e.target.pause();
      }), { rootMargin: "200px" });
      clips.forEach(v => io.observe(v));
    } else clips.forEach(play);
  }

  document.addEventListener("click", e => {
    const btn = e.target.closest('figure[data-set] [role="tablist"] button[data-set]');
    if (!btn) return;
    const fig = btn.closest("figure[data-set]");
    fig.dataset.set = btn.dataset.set;
    btn.closest('[role="tablist"]').querySelectorAll("button[data-set]").forEach(b => {
      b.setAttribute("aria-selected", String(b === btn));
    });
  });
})();
