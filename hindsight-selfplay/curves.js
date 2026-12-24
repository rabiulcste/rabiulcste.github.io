// Unified native SVG curve renderer for the HSP project page.
// One consistent visual grammar everywhere:
//   - HSP (Ours): royal blue solid (--accent), soft shaded band, filled endpoint dot
//   - Passive Twins / Passive CRL (M=5): dark slate dashed (--c-twins), subtle band
//   - Secondary baselines: quiet muted strokes that lift to full color on hover or toggle
{
  const UTD_STYLE = {
    hsp:    { label: 'HSP', c: 'var(--accent)', w: 2.25, dash: '', tier: 2 },
    twins:  { label: 'Passive Twins', c: 'var(--c-twins)', w: 1.6, dash: '6 3', tier: 1 },
    diff:   { label: 'Difficulty only', c: 'var(--c-sky)', w: 1.35, dash: '4 2.5', tier: 0 },
    sigmav: { label: 'Disagreement only', c: 'var(--c-violet)', w: 1.35, dash: '2 2.5', tier: 0 }
  };

  const MANIP_STYLE = {
    hsp_prop_unified: { label: 'HSP (Ours)', c: 'var(--accent)', w: 2.25, dash: '', tier: 2 },
    passive_twins:    { label: 'Passive Twins', c: 'var(--c-twins)', w: 1.6, dash: '6 3', tier: 1 },
    vds_unified:      { label: 'VDS (unified)', c: 'var(--c-violet)', w: 1.3, dash: '5 2.5 1.5 2.5', tier: 0 },
    outpace_faithful: { label: 'OUTPACE', c: 'var(--c-plum)', w: 1.3, dash: '4 2 1.2 2', tier: 0 },
    sac_her:          { label: 'Passive HER', c: 'var(--muted)', w: 1.3, dash: '2 2.5', tier: 0 },
    mega_faithful:    { label: 'MEGA', c: 'var(--c-amber)', w: 1.3, dash: '6 3', tier: 0 }
  };

  const WIDTH_STYLE = {
    hsp:   { label: 'HSP (Ours)', c: 'var(--accent)', w: 2.25, dash: '', tier: 2 },
    twins: { label: 'Passive Twins', c: 'var(--c-twins)', w: 1.6, dash: '6 3', tier: 1 },
    pas:   { label: 'Passive HER', c: 'var(--muted)', w: 1.35, dash: '2 2.5', tier: 0 }
  };

  const JAX_STYLE = {
    hsp: { label: 'CRL + HSP (Ours)', c: 'var(--accent)', w: 2.25, dash: '', tier: 2 },
    m5:  { label: 'Passive CRL (M=5)', c: 'var(--c-twins)', w: 1.6, dash: '6 3', tier: 1 },
    vds: { label: 'CRL + VDS (unified)', c: 'var(--c-violet)', w: 1.35, dash: '5 2.5 1.5 2.5', tier: 0 },
    m1:  { label: 'Passive CRL (M=1)', c: 'var(--muted)', w: 1.3, dash: '2 2.5', tier: 0 }
  };

  const swatch = s =>
    `<svg class="sw" width="20" height="10" aria-hidden="true">` +
    `<line x1="1" y1="5" x2="19" y2="5" stroke="${s.c}" stroke-width="${s.w}"` +
    `${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}${s.tier === 0 ? ' opacity="0.72"' : ''}/>` +
    (s.tier === 2 ? `<circle cx="10" cy="5" r="2.8" fill="${s.c}" stroke="var(--bg)" stroke-width="1"/>` : '') +
    `</svg>`;

  function strokeFor(st, focusKey) {
    if (focusKey) {
      if (focusKey === st._key) return { col: st.c, op: 1, w: Math.max(st.w, 2.2) };
      return { col: st.tier === 2 ? st.c : 'var(--muted)', op: st.tier === 2 ? 0.35 : 0.22, w: st.w };
    }
    if (st.tier === 2) return { col: st.c, op: 1, w: st.w };
    if (st.tier === 1) return { col: st.c, op: 0.92, w: st.w };
    return { col: st.c, op: 0.56, w: st.w };
  }

  // ---- 1. Discrete-x scaling curves: UTD (FetchPush), Failures (FetchPush), MLP Width (4 tasks)
  function renderLegend(legEl, styles, breakAfter) {
    if (!legEl) return;
    legEl.innerHTML = Object.keys(styles).map((k, i) => {
      const s = styles[k];
      return `<b${s.tier === 2 ? ' class="ours"' : ''}>${swatch(s)}${s.label}</b>` +
        (breakAfter && i + 1 === breakAfter ? `<span class="legend-br" aria-hidden="true"></span>` : '');
    }).join('');
  }

  function drawUtd(el, D) {
    if (!el || !D) return;
    const isNarrow = window.innerWidth <= 767;
    const W = Math.max(el.clientWidth || 298, 250);
    const m = { l: 40, r: 16, t: 30, b: 36 };
    const ph = isNarrow ? 144 : 150;
    const H = Math.round(m.t + ph + m.b);
    el.style.height = H + 'px';
    const pw = W - m.l - m.r;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1, v))) * ph;

    let svg = `<text class="ttl" x="${m.l}" y="14">Compute scaling<tspan class="tsub"> · FetchPush (60k)</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${D.labels[i]}</text>`;
    }
    svg += `<text class="ax" x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Update-to-data ratio (+r = resets)</text>`;
    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;

    const order = [...D.series].sort((a, b) => UTD_STYLE[a.key].tier - UTD_STYLE[b.key].tier);
    for (const s of order) {
      const st = UTD_STYLE[s.key];
      if (st.tier >= 1) {
        const up = s.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v + s.sd[i]).toFixed(1)}`);
        const dn = s.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v - s.sd[i]).toFixed(1)}`).reverse();
        svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="${st.c}" style="opacity:${st.tier === 2 ? 0.16 : 0.08}"/>`;
      }
    }
    for (const s of order) {
      const st = UTD_STYLE[s.key];
      const pts = s.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      const op = st.tier === 2 ? 1 : st.tier === 1 ? 0.92 : 0.62;
      svg += `<path class="mu" d="${pts}" stroke="${st.c}" stroke-width="${st.w}" opacity="${op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      for (let i = 0; i < n; i++) {
        if (st.tier >= 1 || i === n - 1) {
          const cx = X(i).toFixed(1), cy = Y(s.mu[i]).toFixed(1);
          if (st.tier === 2 && i === n - 1) svg += `<circle cx="${cx}" cy="${cy}" r="7" fill="${st.c}" opacity="0.16"/>`;
          const r = st.tier === 2 ? 3.3 : 2.5;
          svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.2 : 1.3}" opacity="${op}"/>`;
        }
      }
    }

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;
  }

  function drawFailures(el, D) {
    if (!el || !D) return;
    const isNarrow = window.innerWidth <= 767;
    const W = Math.max(el.clientWidth || 298, 250);
    const m = { l: 40, r: 16, t: 30, b: 36 };
    const ph = isNarrow ? 144 : 150;
    const H = Math.round(m.t + ph + m.b);
    el.style.height = H + 'px';
    const pw = W - m.l - m.r;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1, v))) * ph;

    const failSub = W < 340 ? ' · 8.4k, 10 seeds' : ' · 8.4k buffer, 10 seeds';
    let svg = `<text class="ttl" x="${m.l}" y="14">Learning from failures<tspan class="tsub">${failSub}</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${D.labels[i]}</text>`;
    }
    svg += `<text class="ax" x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Failed episode fraction</text>`;

    // Online cold-start collapse band (0-10%)
    const y10 = Y(0.10), y0 = Y(0);
    svg += `<defs><marker id="hsp-fail-ah" viewBox="0 0 8 8" refX="6.5" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M2 1.8L6.5 4L2 6.2" fill="none" stroke="var(--accent)" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/></marker></defs>`;
    svg += `<rect x="${m.l}" y="${y10.toFixed(1)}" width="${pw}" height="${(y0 - y10).toFixed(1)}" fill="var(--c-rose)" opacity="0.11"/>`;
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y10.toFixed(1)}" y2="${y10.toFixed(1)}" stroke="var(--c-rose)" stroke-width="1" stroke-dasharray="3 3" opacity="0.78"/>`;
    svg += `<text x="${(m.l + 6).toFixed(1)}" y="${(y10 - 6.5).toFixed(1)}" style="fill:var(--c-rose);font-weight:500;font-size:10.5px;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round">Drop failures online (cold start): 0&ndash;10%</text>`;

    // All-success reference line
    const yRef = Y(D.mu[0]);
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${yRef.toFixed(1)}" y2="${yRef.toFixed(1)}" stroke="var(--muted)" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.5"/>`;

    // Main offline equal-size curve
    const up = D.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v + D.sd[i]).toFixed(1)}`);
    const dn = D.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v - D.sd[i]).toFixed(1)}`).reverse();
    svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="var(--accent)" style="opacity:0.14"/>`;
    const pts = D.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    svg += `<path class="mu" d="${pts}" stroke="var(--accent)" stroke-width="2.25"/>`;
    const ex = X(n - 1), ey = Y(D.mu[n - 1]);
    svg += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="7" fill="var(--accent)" opacity="0.16"/>`;
    for (let i = 0; i < n; i++) {
      svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(D.mu[i]).toFixed(1)}" r="3.4" fill="var(--accent)" stroke="var(--bg)" stroke-width="1.2"/>`;
    }

    // Borderless editorial annotation + delicate curved hairline to 100%-failure endpoint
    svg += `<text x="${(X(0.05)).toFixed(1)}" y="${(Y(0.675)).toFixed(1)}" style="fill:var(--accent);font-weight:600;font-size:10.5px;paint-order:stroke;stroke:var(--bg);stroke-width:4px;stroke-linejoin:round">Offline equal-size buffer</text>`;
    const tx = ex - 16, ty = Y(0.415);
    const sx = tx - 2, sy = ty - 14;
    const hx = ex - 4, hy = ey + 8.5;
    const cx = ex - 1, cy = (sy + hy) / 2;
    svg += `<path class="callout-ln" d="M${sx.toFixed(1)} ${sy.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${hx.toFixed(1)} ${hy.toFixed(1)}" marker-end="url(#hsp-fail-ah)"/>`;
    svg += `<text class="callout-hd" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="end">100% failures &rarr; 80% solved</text>`;
    svg += `<text class="callout-sub" x="${tx.toFixed(1)}" y="${(ty + 13).toFixed(1)}" text-anchor="end">hindsight relabels failures</text>`;

    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;
  }

  function drawWidth(el, D) {
    if (!el || !D) return;
    const isNarrow = window.innerWidth <= 767;
    const W = Math.max(el.clientWidth || 460, 250);
    const m = { l: 40, r: 16, t: 30, b: 36 };
    const ph = isNarrow ? 138 : 144;
    const H = Math.round(m.t + ph + m.b);
    el.style.height = H + 'px';
    const pw = W - m.l - m.r;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1, v))) * ph;

    let svg = `<text class="ttl" x="${m.l}" y="14">Network width scaling<tspan class="tsub"> · 4-task manipulation mean</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      const anchor = i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle';
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${D.labels[i]}</text>`;
    }
    svg += `<text class="ax" x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">SAC MLP hidden width</text>`;
    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;

    const order = [...D.series].sort((a, b) => WIDTH_STYLE[a.key].tier - WIDTH_STYLE[b.key].tier);
    for (const s of order) {
      const st = WIDTH_STYLE[s.key];
      const op = st.tier === 2 ? 1 : st.tier === 1 ? 0.92 : 0.72;
      const pts = s.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      svg += `<path class="mu" d="${pts}" stroke="${st.c}" stroke-width="${st.w}" opacity="${op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      for (let i = 0; i < n; i++) {
        const cx = X(i).toFixed(1), cy = Y(s.mu[i]).toFixed(1);
        if (st.tier === 2 && i === n - 1) svg += `<circle cx="${cx}" cy="${cy}" r="7" fill="${st.c}" opacity="0.16"/>`;
        svg += `<circle cx="${cx}" cy="${cy}" r="${st.tier === 2 ? 3.3 : 2.6}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.2 : 1.3}" opacity="${op}"/>`;
      }
    }

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;
  }

  // ---- 2. Interactive small-multiple learning curves (#manip-mult and #jax-mult)
  function buildMultiples(mountId, legendId, panels, styles, xUnit) {
    const mount = document.getElementById(mountId);
    const legEl = document.getElementById(legendId);
    if (!mount || !legEl || !panels) return;

    const order = Object.keys(styles);
    order.forEach(k => { styles[k]._key = k; });
    const active = new Set(order);
    let focusKey = null;

    legEl.innerHTML = order.map(k => {
      const s = styles[k];
      return `<button type="button" data-k="${k}" aria-pressed="true">${swatch(s)}<b class="${s.tier === 2 ? 'ours' : ''}">${s.label}</b></button>`;
    }).join('');

    mount.innerHTML = panels.map((p, i) =>
      `<div class="curve-panel" data-idx="${i}" role="img" aria-label="${p.title} learning curve"><svg></svg></div>`
    ).join('');

    const panelEls = Array.from(mount.querySelectorAll('.curve-panel'));

    function drawOne(el, P, idx) {
      const W = Math.max(el.clientWidth || 296, 250);
      const isNarrow = window.innerWidth <= 767;
      const showX = isNarrow || idx >= panels.length - 2;

      const xmax = P.budget_k || P.budget_m || 100;
      const ymaxRaw = P.ymax || 1.0;
      const yt = ymaxRaw <= 0.35 ? [0, 0.1, 0.2, 0.3]
               : ymaxRaw <= 0.65 ? [0, 0.2, 0.4, 0.6]
               : ymaxRaw <= 0.85 ? [0, 0.2, 0.4, 0.6, 0.8]
               : [0, 0.25, 0.5, 0.75, 1.0];
      const ymax = yt[yt.length - 1];
      const xt = [0, xmax / 2, xmax];

      const m = { l: 40, r: 16, t: 28, b: showX ? 34 : 22 };
      const ph = isNarrow ? 144 : 152;
      const H = Math.round(m.t + ph + m.b);
      el.style.height = H + 'px';
      const pw = Math.max(40, W - m.l - m.r);
      const X = v => m.l + (v / xmax) * pw;
      const Y = v => m.t + (1 - Math.max(0, Math.min(ymax, v)) / ymax) * ph;

      const cid = `${mountId}-c${idx}`;
      let svg = `<defs><clipPath id="${cid}"><rect x="${m.l}" y="${m.t - 8}" width="${pw + 12}" height="${ph + 16}"/></clipPath></defs>`;

      // Clean title (avoid double parentheses on 16-layer ResNet)
      const isD16 = P.id === 'ant_hardest_d16';
      const titleMain = isD16 ? 'AntHardestMaze · 16-layer' : P.title;
      const titleSub = isD16 ? (W < 350 ? ` (${xmax}${xUnit})` : ` (${xmax}${xUnit}, HSP vs. M=5)`) : ` (${xmax}${xUnit})`;
      svg += `<text class="ttl" x="${m.l}" y="14">${titleMain}<tspan class="tsub">${titleSub}</tspan></text>`;

      for (const v of yt) {
        const yy = Y(v).toFixed(1);
        svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
        svg += `<text x="${m.l - 7}" y="${(+yy + 3.5).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
      }
      for (const v of xt) {
        const xx = X(v).toFixed(1);
        const anchor = v === 0 ? 'start' : v === xmax ? 'end' : 'middle';
        svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${v === 0 ? '0' : v + xUnit}</text>`;
      }
      if (showX) svg += `<text class="ax" x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Env steps</text>`;

      svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;

      const vis = P.series.filter(s => active.has(s.key) && styles[s.key]);
      vis.sort((a, b) => {
        const fa = a.key === focusKey ? 3 : styles[a.key].tier;
        const fb = b.key === focusKey ? 3 : styles[b.key].tier;
        return fa - fb;
      });

      svg += `<g clip-path="url(#${cid})">`;
      for (const s of vis) {
        const st = styles[s.key];
        if (st.tier >= 1 || s.key === focusKey) {
          const up = s.x.map((xv, i) => `${X(xv).toFixed(1)} ${Y(s.mu[i] + s.sd[i]).toFixed(1)}`);
          const dn = s.x.map((xv, i) => `${X(xv).toFixed(1)} ${Y(s.mu[i] - s.sd[i]).toFixed(1)}`).reverse();
          const bop = (focusKey && focusKey !== s.key) ? 0.04 : (st.tier === 2 ? 0.16 : 0.08);
          svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="${st.c}" style="opacity:${bop}"/>`;
        }
      }
      for (const s of vis) {
        const st = styles[s.key];
        const lk = strokeFor(st, focusKey);
        const pts = s.x.map((xv, i) => `${i ? 'L' : 'M'}${X(xv).toFixed(1)} ${Y(s.mu[i]).toFixed(1)}`).join('');
        svg += `<path class="mu" d="${pts}" stroke="${lk.col}" stroke-width="${lk.w}" opacity="${lk.op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
        if (s.x.length) {
          const lx = X(s.x[s.x.length - 1]);
          const ly = Y(s.mu[s.mu.length - 1]);
          if (st.tier >= 1 || s.key === focusKey) {
            if (st.tier === 2) svg += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="7" fill="${st.c}" opacity="${(lk.op * 0.16).toFixed(2)}"/>`;
            svg += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${st.tier === 2 ? 3.3 : 2.5}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.2 : 1.3}" opacity="${lk.op}"/>`;
          }
        }
      }
      svg += `</g>`;

      const svgEl = el.querySelector('svg');
      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = svg;
    }

    const redraw = () => panels.forEach((p, i) => drawOne(panelEls[i], p, i));

    // Toggle on click, highlight on legend hover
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
    legEl.addEventListener('mouseover', e => {
      const btn = e.target.closest('button[data-k]');
      const nk = btn ? btn.dataset.k : null;
      if (nk !== focusKey) { focusKey = nk; redraw(); }
    });
    legEl.addEventListener('mouseleave', () => {
      if (focusKey !== null) { focusKey = null; redraw(); }
    });

    redraw();
    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(redraw, 80); });
  }

  function init() {
    if (typeof HSP_CURVES === 'undefined') return;
    renderLegend(document.getElementById('utd-legend'), UTD_STYLE, 2);
    renderLegend(document.getElementById('width-legend'), WIDTH_STYLE);
    const drawAllSingle = () => {
      drawUtd(document.getElementById('utd-panel'), HSP_CURVES.utd);
      drawFailures(document.getElementById('fail-panel'), HSP_CURVES.failures);
      drawWidth(document.getElementById('width-panel'), HSP_CURVES.width);
    };
    drawAllSingle();
    let tSingle;
    window.addEventListener('resize', () => { clearTimeout(tSingle); tSingle = setTimeout(drawAllSingle, 80); });

    if (document.getElementById('manip-mult')) {
      buildMultiples('manip-mult', 'manip-legend', HSP_CURVES.manip, MANIP_STYLE, 'k');
    }
    if (document.getElementById('jax-mult')) {
      const jaxHeadline = HSP_CURVES.jax.filter(p => p.id === 'ant_push' || p.id === 'ant_hardest_d16');
      buildMultiples('jax-mult', 'jax-legend', jaxHeadline, JAX_STYLE, 'M');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
