// Interactive 2x2 learning-curve small multiples for the HSP project page.
// Reads HSP_CURVES from hsp-data.js and renders live SVG curves matching rabiul.me's project.css tokens.
{
  const MANIP_STYLE = {
    hsp_prop_unified: { label: 'HSP (Ours)', c: 'var(--accent)', w: 2.4, dash: '', ours: true },
    passive_twins:    { label: 'Passive Twins', c: 'var(--c-teal)', w: 1.7, dash: '6 3', ours: false },
    vds_unified:      { label: 'VDS (unified)', c: 'var(--c-indigo)', w: 1.5, dash: '5 2.5 1.5 2.5', ours: false },
    outpace_faithful: { label: 'OUTPACE', c: 'var(--c-plum)', w: 1.5, dash: '4 2 1.2 2', ours: false },
    sac_her:          { label: 'Passive HER', c: 'var(--c-slate)', w: 1.5, dash: '2 2.5', ours: false },
    mega_faithful:    { label: 'MEGA', c: 'var(--c-amber)', w: 1.5, dash: '6 3', ours: false }
  };

  const JAX_STYLE = {
    hsp: { label: 'CRL + HSP (Ours)', c: 'var(--accent)', w: 2.4, dash: '', ours: true },
    vds: { label: 'CRL + VDS (unified)', c: 'var(--c-violet)', w: 1.7, dash: '5 2.5 1.5 2.5', ours: false },
    m5:  { label: 'Passive CRL (M=5)', c: 'var(--c-slate)', w: 1.6, dash: '6 3', ours: false },
    m1:  { label: 'Passive CRL (M=1)', c: 'var(--muted)', w: 1.4, dash: '2 2.5', ours: false }
  };

  const swatch = s =>
    `<svg class="sw" width="20" height="10" aria-hidden="true">` +
    `<line x1="1" y1="5" x2="19" y2="5" stroke="${s.c}" stroke-width="${s.w}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>` +
    (s.ours ? `<circle cx="10" cy="5" r="2.8" fill="${s.c}" stroke="var(--bg)" stroke-width="1"/>` : '') +
    `</svg>`;

  function buildSection(mountId, legendId, panels, styles, xUnit) {
    const mount = document.getElementById(mountId);
    const legEl = document.getElementById(legendId);
    if (!mount || !legEl || !panels) return;

    const order = Object.keys(styles);
    const active = new Set(order);

    // Interactive toggleable legend
    legEl.innerHTML = order.map(k => {
      const s = styles[k];
      return `<button type="button" data-k="${k}" aria-pressed="true">${swatch(s)}<b class="${s.ours ? 'ours' : ''}">${s.label}</b></button>`;
    }).join('');

    // Build panel containers
    mount.innerHTML = panels.map((p, i) =>
      `<div class="curve-panel" data-idx="${i}" role="img" aria-label="${p.title} learning curve"><svg></svg><div class="tip"></div></div>`
    ).join('');

    const panelEls = Array.from(mount.querySelectorAll('.curve-panel'));

    function drawOne(el, P, idx) {
      const W = Math.max(el.clientWidth || 340, 260);
      const H = Math.max(el.clientHeight || 196, 160);
      const isNarrow = window.innerWidth <= 767;
      const showY = isNarrow || idx % 2 === 0;
      const showX = isNarrow || idx >= panels.length - 2;

      const xmax = P.budget_k || P.budget_m || 100;
      const ymax = P.ymax || 1.0;
      const yt = ymax <= 0.35 ? [0, 0.1, 0.2, 0.3]
               : ymax <= 0.65 ? [0, 0.2, 0.4, 0.6]
               : ymax <= 0.85 ? [0, 0.2, 0.4, 0.6, 0.8]
               : [0, 0.25, 0.5, 0.75, 1.0];
      const xt = [0, xmax / 2, xmax];

      const m = { l: showY ? 54 : 36, r: 12, t: 24, b: showX ? 34 : 22 };
      const pw = Math.max(40, W - m.l - m.r);
      const ph = Math.max(40, H - m.t - m.b);
      const X = v => m.l + (v / xmax) * pw;
      const Y = v => m.t + (1 - Math.max(0, Math.min(ymax, v)) / ymax) * ph;

      const cid = `${mountId}-c${idx}`;
      let svg = `<defs><clipPath id="${cid}"><rect x="${m.l}" y="${m.t - 4}" width="${pw + 4}" height="${ph + 8}"/></clipPath></defs>`;

      // Panel title + budget subtitle
      svg += `<text class="ttl" x="${m.l}" y="14">${P.title}<tspan class="tsub"> (${xmax}${xUnit})</tspan></text>`;

      // Horizontal grid + y ticks
      for (const v of yt) {
        const yy = Y(v).toFixed(1);
        svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
        svg += `<text x="${m.l - 7}" y="${(+yy + 3.8).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
      }
      // Vertical grid + x ticks
      for (const v of xt) {
        const xx = X(v).toFixed(1);
        if (v > 0 && v < xmax) svg += `<line class="grid" x1="${xx}" x2="${xx}" y1="${m.t}" y2="${H - m.b}"/>`;
        const anchor = v === 0 ? 'start' : v === xmax ? 'end' : 'middle';
        svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${v === 0 ? '0' : v + xUnit}</text>`;
      }
      if (showX) {
        svg += `<text x="${(m.l + W - m.r) / 2}" y="${H - 4}" text-anchor="middle">Env steps</text>`;
      }
      if (showY) {
        svg += `<text transform="translate(11 ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">Success</text>`;
      }

      // Axes
      svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;
      svg += `<line class="axis" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;

      // Curves & shaded bands (draw baselines first, HSP on top)
      const vis = P.series.filter(s => active.has(s.key) && styles[s.key]);
      vis.sort((a, b) => (styles[a.key].ours ? 1 : 0) - (styles[b.key].ours ? 1 : 0));

      svg += `<g clip-path="url(#${cid})">`;
      for (const s of vis) {
        const st = styles[s.key];
        if (st.ours || s.key === 'passive_twins' || s.key === 'm5') {
          const up = s.x.map((xv, i) => `${X(xv).toFixed(1)} ${Y(s.mu[i] + s.sd[i]).toFixed(1)}`);
          const dn = s.x.map((xv, i) => `${X(xv).toFixed(1)} ${Y(s.mu[i] - s.sd[i]).toFixed(1)}`).reverse();
          svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="${st.c}" style="opacity:${st.ours ? 0.18 : 0.09}"/>`;
        }
      }
      for (const s of vis) {
        const st = styles[s.key];
        const pts = s.x.map((xv, i) => `${i ? 'L' : 'M'}${X(xv).toFixed(1)} ${Y(s.mu[i]).toFixed(1)}`).join('');
        svg += `<path class="mu" d="${pts}" stroke="${st.c}" stroke-width="${st.w}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
        if (st.ours && s.x.length) {
          const lx = X(s.x[s.x.length - 1]).toFixed(1);
          const ly = Y(s.mu[s.mu.length - 1]).toFixed(1);
          svg += `<circle cx="${lx}" cy="${ly}" r="3.2" fill="${st.c}" stroke="var(--bg)" stroke-width="1.2"/>`;
        }
      }
      svg += `<line class="xh" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" style="display:none"/>`;
      svg += `</g>`;

      const svgEl = el.querySelector('svg');
      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = svg;

      // Hover readout
      const tip = el.querySelector('.tip');
      const xh = svgEl.querySelector('.xh');
      el.onmousemove = e => {
        const r = el.getBoundingClientRect();
        const px = e.clientX - r.left;
        if (px < m.l || px > W - m.r) { tip.style.display = 'none'; xh.style.display = 'none'; return; }
        const xv = ((px - m.l) / pw) * xmax;
        xh.setAttribute('x1', px.toFixed(1));
        xh.setAttribute('x2', px.toFixed(1));
        xh.style.display = 'block';
        const rows = vis.slice().reverse().map(s => {
          const st = styles[s.key];
          let bi = 0, bd = Infinity;
          s.x.forEach((t, i) => { const d = Math.abs(t - xv); if (d < bd) { bd = d; bi = i; } });
          const pct = Math.round(s.mu[bi] * 100);
          return `<div style="color:${st.c};font-weight:${st.ours ? 600 : 400}">${st.label}: ${pct}%</div>`;
        });
        tip.innerHTML = `<div style="color:var(--muted);margin-bottom:2px">${Math.round(xv)}${xUnit} steps</div>${rows.join('')}`;
        tip.style.display = 'block';
        const tw = tip.offsetWidth;
        tip.style.left = (px + 12 + tw > W ? Math.max(4, px - tw - 10) : px + 10) + 'px';
        tip.style.top = (m.t + 4) + 'px';
      };
      el.onmouseleave = () => { tip.style.display = 'none'; xh.style.display = 'none'; };
    }

    const redraw = () => panels.forEach((p, i) => drawOne(panelEls[i], p, i));

    legEl.addEventListener('click', e => {
      const btn = e.target.closest('button[data-k]');
      if (!btn) return;
      const k = btn.dataset.k;
      if (active.has(k) && active.size > 1) {
        active.delete(k);
        btn.setAttribute('aria-pressed', 'false');
      } else {
        active.add(k);
        btn.setAttribute('aria-pressed', 'true');
      }
      redraw();
    });

    redraw();
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(redraw, 80); });
  }

  function init() {
    if (typeof HSP_CURVES === 'undefined') return;
    if (document.getElementById('manip-mult')) {
      buildSection('manip-mult', 'manip-legend', HSP_CURVES.manip, MANIP_STYLE, 'k');
    }
    if (document.getElementById('jax-mult')) {
      const jaxHeadline = HSP_CURVES.jax.filter(p => p.id === 'ant_push' || p.id === 'ant_hardest_d16');
      buildSection('jax-mult', 'jax-legend', jaxHeadline, JAX_STYLE, 'M');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
