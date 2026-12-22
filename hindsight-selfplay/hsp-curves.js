// Unified native SVG curve renderer for the HSP project page.
// One consistent visual grammar everywhere:
//   - HSP (Ours): royal blue solid (--accent), soft shaded band, filled endpoint dot
//   - Passive Twins / Passive CRL (M=5): dark slate dashed (--c-twins), subtle band
//   - Secondary baselines: quiet muted strokes that lift to full color on hover or toggle
{
  const UTD_STYLE = {
    hsp:    { label: 'HSP', short: 'HSP', c: 'var(--accent)', w: 2.5, dash: '', tier: 2 },
    twins:  { label: 'Passive Twins', short: 'Twins', c: 'var(--c-twins)', w: 1.8, dash: '6 3', tier: 1 },
    diff:   { label: 'Difficulty only', short: 'Diff.', c: 'var(--c-sky)', w: 1.4, dash: '4 2.5', tier: 0 },
    sigmav: { label: 'Disagreement only', short: 'Disag.', c: 'var(--c-violet)', w: 1.4, dash: '2 2.5', tier: 0 }
  };

  const MANIP_STYLE = {
    hsp_prop_unified: { label: 'HSP (Ours)', short: 'HSP', c: 'var(--accent)', w: 2.5, dash: '', tier: 2 },
    passive_twins:    { label: 'Passive Twins', short: 'Twins', c: 'var(--c-twins)', w: 1.8, dash: '6 3', tier: 1 },
    vds_unified:      { label: 'VDS (unified)', short: 'VDS', c: 'var(--c-violet)', w: 1.35, dash: '5 2.5 1.5 2.5', tier: 0 },
    outpace_faithful: { label: 'OUTPACE', short: 'OUTPACE', c: 'var(--c-plum)', w: 1.35, dash: '4 2 1.2 2', tier: 0 },
    sac_her:          { label: 'Passive HER', short: 'HER', c: 'var(--muted)', w: 1.35, dash: '2 2.5', tier: 0 },
    mega_faithful:    { label: 'MEGA', short: 'MEGA', c: 'var(--c-amber)', w: 1.35, dash: '6 3', tier: 0 }
  };

  const WIDTH_STYLE = {
    hsp:   { label: 'HSP (Ours)', short: 'HSP', c: 'var(--accent)', w: 2.5, dash: '', tier: 2 },
    twins: { label: 'Passive Twins', short: 'Twins', c: 'var(--c-twins)', w: 1.8, dash: '6 3', tier: 1 },
    pas:   { label: 'Passive HER', short: 'HER', c: 'var(--muted)', w: 1.4, dash: '2 2.5', tier: 0 }
  };

  const JAX_STYLE = {
    hsp: { label: 'CRL + HSP (Ours)', short: 'HSP', c: 'var(--accent)', w: 2.5, dash: '', tier: 2 },
    m5:  { label: 'Passive CRL (M=5)', short: 'M=5', c: 'var(--c-twins)', w: 1.8, dash: '6 3', tier: 1 },
    vds: { label: 'CRL + VDS (unified)', short: 'VDS', c: 'var(--c-violet)', w: 1.4, dash: '5 2.5 1.5 2.5', tier: 0 },
    m1:  { label: 'Passive CRL (M=1)', short: 'M=1', c: 'var(--muted)', w: 1.35, dash: '2 2.5', tier: 0 }
  };

  // Collision-free vertical spreading for right-margin direct end labels
  function spread(items, gap, lo, hi) {
    items.sort((a, b) => a.y - b.y);
    for (let it = 0; it < 120; it++) {
      let moved = false;
      for (let i = 1; i < items.length; i++) {
        const d = items[i].y - items[i - 1].y;
        if (d < gap - 0.01) {
          items[i - 1].y -= (gap - d) / 2;
          items[i].y += (gap - d) / 2;
          moved = true;
        }
      }
      items.forEach(l => { l.y = Math.max(lo, Math.min(hi, l.y)); });
      if (!moved) break;
    }
    for (let i = 1; i < items.length; i++) items[i].y = Math.max(items[i].y, items[i - 1].y + gap);
    for (let i = items.length - 2; i >= 0; i--) items[i].y = Math.min(items[i].y, items[i + 1].y - gap);
  }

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
  function drawUtd(el, D) {
    if (!el || !D) return;
    const W = Math.max(el.clientWidth || 380, 280);
    const H = Math.max(el.clientHeight || 226, 190);
    const m = { l: 50, r: 68, t: 28, b: 36 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1, v))) * ph;

    let svg = `<text class="ttl" x="${m.l}" y="15">Compute scaling<tspan class="tsub"> · FetchPush (60k)</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.6).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      if (i > 0 && i < n - 1) svg += `<line class="grid" x1="${xx}" x2="${xx}" y1="${m.t}" y2="${H - m.b}"/>`;
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="middle">${D.labels[i]}</text>`;
    }
    svg += `<text x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Update-to-data ratio (+r = resets)</text>`;
    svg += `<text transform="translate(11 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">Success</text>`;
    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;
    svg += `<line class="axis" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;

    const order = [...D.series].sort((a, b) => UTD_STYLE[a.key].tier - UTD_STYLE[b.key].tier);
    for (const s of order) {
      const st = UTD_STYLE[s.key];
      if (st.tier >= 1) {
        const up = s.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v + s.sd[i]).toFixed(1)}`);
        const dn = s.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v - s.sd[i]).toFixed(1)}`).reverse();
        svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="${st.c}" style="opacity:${st.tier === 2 ? 0.16 : 0.08}"/>`;
      }
    }
    const ends = [];
    for (const s of order) {
      const st = UTD_STYLE[s.key];
      const pts = s.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      const op = st.tier === 2 ? 1 : st.tier === 1 ? 0.92 : 0.62;
      svg += `<path class="mu" d="${pts}" stroke="${st.c}" stroke-width="${st.w}" opacity="${op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      for (let i = 0; i < n; i++) {
        if (st.tier >= 1 || i === n - 1) {
          const r = st.tier === 2 ? 3.2 : 2.5;
          svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(s.mu[i]).toFixed(1)}" r="${r}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.1 : 1.3}" opacity="${op}"/>`;
        }
      }
      ends.push({ y: Y(s.mu[n - 1]), text: `${st.short} ${Math.round(s.mu[n - 1] * 100)}%`, c: st.c, bold: st.tier === 2, op });
    }
    spread(ends, 13, m.t + 6, H - m.b - 4);
    for (const l of ends) {
      svg += `<text class="end" x="${(W - m.r + 7).toFixed(1)}" y="${(l.y + 3.5).toFixed(1)}" style="fill:${l.c};opacity:${l.op};font-weight:${l.bold ? 600 : 400}">${l.text}</text>`;
    }

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;

    // Hover readout
    const tip = el.querySelector('.tip');
    el.onmousemove = e => {
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      if (px < m.l || px > W - m.r) { tip.style.display = 'none'; return; }
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / pw) * (n - 1))));
      const rows = [...D.series].map(s => {
        const st = UTD_STYLE[s.key];
        return `<div style="color:${st.c};font-weight:${st.tier === 2 ? 600 : 400}">${st.label}: ${Math.round(s.mu[i] * 100)}%</div>`;
      });
      tip.innerHTML = `<div style="color:var(--muted);margin-bottom:2px">UTD ${D.labels[i]}</div>${rows.join('')}`;
      tip.style.display = 'block';
      const tw = tip.offsetWidth;
      tip.style.left = (px + 12 + tw > W ? Math.max(4, px - tw - 10) : px + 10) + 'px';
      tip.style.top = (m.t + 4) + 'px';
    };
    el.onmouseleave = () => { tip.style.display = 'none'; };
  }

  function drawFailures(el, D) {
    if (!el || !D) return;
    const W = Math.max(el.clientWidth || 380, 280);
    const H = Math.max(el.clientHeight || 226, 190);
    const m = { l: 50, r: 18, t: 28, b: 36 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1.05, v)) / 1.05) * ph;

    let svg = `<text class="ttl" x="${m.l}" y="15">Learning from failures<tspan class="tsub"> · 8.4k buffer, 10 seeds</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.6).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="middle">${D.labels[i]}</text>`;
    }
    svg += `<text x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Failed episode fraction</text>`;
    svg += `<text transform="translate(11 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">Success</text>`;

    // Online cold-start collapse band (0-10%)
    const y10 = Y(0.10), y0 = Y(0);
    svg += `<rect x="${m.l}" y="${y10.toFixed(1)}" width="${pw}" height="${(y0 - y10).toFixed(1)}" fill="var(--c-rose)" opacity="0.13"/>`;
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${y10.toFixed(1)}" y2="${y10.toFixed(1)}" stroke="var(--c-rose)" stroke-width="1.1" stroke-dasharray="3 3" opacity="0.85"/>`;
    svg += `<text class="end" x="${(m.l + pw * 0.5).toFixed(1)}" y="${(y10 - 6).toFixed(1)}" text-anchor="middle" style="fill:var(--c-rose);font-weight:600">Drop failures online (cold start): 0–10%</text>`;

    // All-success reference line
    const yRef = Y(D.mu[0]);
    svg += `<line x1="${m.l}" x2="${W - m.r}" y1="${yRef.toFixed(1)}" y2="${yRef.toFixed(1)}" stroke="var(--muted)" stroke-width="1" stroke-dasharray="4 3" opacity="0.6"/>`;

    // Main offline equal-size curve
    const up = D.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v + D.sd[i]).toFixed(1)}`);
    const dn = D.mu.map((v, i) => `${X(i).toFixed(1)} ${Y(v - D.sd[i]).toFixed(1)}`).reverse();
    svg += `<path class="band" d="M${up.join('L')}L${dn.join('L')}Z" fill="var(--accent)" style="opacity:0.16"/>`;
    const pts = D.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
    svg += `<path class="mu" d="${pts}" stroke="var(--accent)" stroke-width="2.5"/>`;
    for (let i = 0; i < n; i++) {
      svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(D.mu[i]).toFixed(1)}" r="3.4" fill="var(--accent)" stroke="var(--bg)" stroke-width="1.2"/>`;
    }

    // Clean direct annotations
    svg += `<text class="end" x="${(X(0.15)).toFixed(1)}" y="${(Y(0.76)).toFixed(1)}" style="fill:var(--accent);font-weight:600">Offline equal-size buffer</text>`;
    const ex = X(n - 1), ey = Y(D.mu[n - 1]);
    svg += `<text class="end" x="${(ex - 10).toFixed(1)}" y="${(ey + 24).toFixed(1)}" text-anchor="end" style="fill:var(--accent);font-weight:600">100% failures → 80% solved</text>`;

    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;
    svg += `<line class="axis" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;

    const tip = el.querySelector('.tip');
    el.onmousemove = e => {
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      if (px < m.l || px > W - m.r) { tip.style.display = 'none'; return; }
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / pw) * (n - 1))));
      tip.innerHTML = `<div style="color:var(--muted);margin-bottom:2px">${D.labels[i]} failed episodes</div>` +
        `<div style="color:var(--accent);font-weight:600">Zero-shot: ${Math.round(D.mu[i] * 100)}% ± ${Math.round(D.sd[i] * 100)}%</div>`;
      tip.style.display = 'block';
      const tw = tip.offsetWidth;
      tip.style.left = (px + 12 + tw > W ? Math.max(4, px - tw - 10) : px + 10) + 'px';
      tip.style.top = (m.t + 26) + 'px';
    };
    el.onmouseleave = () => { tip.style.display = 'none'; };
  }

  function drawWidth(el, D) {
    if (!el || !D) return;
    const W = Math.max(el.clientWidth || 560, 280);
    const H = Math.max(el.clientHeight || 220, 190);
    const m = { l: 50, r: 78, t: 28, b: 36 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const n = D.labels.length;
    const X = i => m.l + (i / (n - 1)) * pw;
    const Y = v => m.t + (1 - Math.max(0, Math.min(1, v))) * ph;

    let svg = `<text class="ttl" x="${m.l}" y="15">Network width scaling<tspan class="tsub"> · 4-task manipulation mean</tspan></text>`;
    for (const v of [0, 0.25, 0.5, 0.75, 1.0]) {
      const yy = Y(v).toFixed(1);
      svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
      svg += `<text x="${m.l - 7}" y="${(+yy + 3.6).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
    }
    for (let i = 0; i < n; i++) {
      const xx = X(i).toFixed(1);
      if (i > 0 && i < n - 1) svg += `<line class="grid" x1="${xx}" x2="${xx}" y1="${m.t}" y2="${H - m.b}"/>`;
      svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="middle">${D.labels[i]}</text>`;
    }
    svg += `<text x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">SAC MLP hidden width</text>`;
    svg += `<text transform="translate(11 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">Success</text>`;
    svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;
    svg += `<line class="axis" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;

    const order = [...D.series].sort((a, b) => WIDTH_STYLE[a.key].tier - WIDTH_STYLE[b.key].tier);
    const ends = [];
    for (const s of order) {
      const st = WIDTH_STYLE[s.key];
      const op = st.tier === 2 ? 1 : st.tier === 1 ? 0.92 : 0.72;
      const pts = s.mu.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('');
      svg += `<path class="mu" d="${pts}" stroke="${st.c}" stroke-width="${st.w}" opacity="${op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
      for (let i = 0; i < n; i++) {
        svg += `<circle cx="${X(i).toFixed(1)}" cy="${Y(s.mu[i]).toFixed(1)}" r="${st.tier === 2 ? 3.3 : 2.6}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.1 : 1.3}" opacity="${op}"/>`;
      }
      ends.push({ y: Y(s.mu[n - 1]), text: `${st.short} ${Math.round(s.mu[n - 1] * 100)}%`, c: st.c, bold: st.tier === 2, op });
    }
    spread(ends, 14, m.t + 6, H - m.b - 4);
    for (const l of ends) {
      svg += `<text class="end" x="${(W - m.r + 8).toFixed(1)}" y="${(l.y + 3.5).toFixed(1)}" style="fill:${l.c};opacity:${l.op};font-weight:${l.bold ? 600 : 400}">${l.text}</text>`;
    }

    const svgEl = el.querySelector('svg');
    svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svgEl.innerHTML = svg;

    const tip = el.querySelector('.tip');
    el.onmousemove = e => {
      const r = el.getBoundingClientRect();
      const px = e.clientX - r.left;
      if (px < m.l || px > W - m.r) { tip.style.display = 'none'; return; }
      const i = Math.max(0, Math.min(n - 1, Math.round(((px - m.l) / pw) * (n - 1))));
      const rows = D.series.map(s => {
        const st = WIDTH_STYLE[s.key];
        return `<div style="color:${st.c};font-weight:${st.tier === 2 ? 600 : 400}">${st.label}: ${Math.round(s.mu[i] * 100)}%</div>`;
      });
      tip.innerHTML = `<div style="color:var(--muted);margin-bottom:2px">Width ${D.labels[i]}</div>${rows.join('')}`;
      tip.style.display = 'block';
      const tw = tip.offsetWidth;
      tip.style.left = (px + 12 + tw > W ? Math.max(4, px - tw - 10) : px + 10) + 'px';
      tip.style.top = (m.t + 4) + 'px';
    };
    el.onmouseleave = () => { tip.style.display = 'none'; };
  }

  // ---- 2. Interactive small-multiple learning curves (#manip-mult and #jax-mult)
  function buildMultiples(mountId, legendId, panels, styles, xUnit, labelAll) {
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
      `<div class="curve-panel" data-idx="${i}" role="img" aria-label="${p.title} learning curve"><svg></svg><div class="tip"></div></div>`
    ).join('');

    const panelEls = Array.from(mount.querySelectorAll('.curve-panel'));

    function drawOne(el, P, idx) {
      const W = Math.max(el.clientWidth || 360, 260);
      const H = Math.max(el.clientHeight || 206, 170);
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

      const m = { l: showY ? 52 : 36, r: 64, t: 25, b: showX ? 34 : 22 };
      const pw = Math.max(40, W - m.l - m.r);
      const ph = Math.max(40, H - m.t - m.b);
      const X = v => m.l + (v / xmax) * pw;
      const Y = v => m.t + (1 - Math.max(0, Math.min(ymax, v)) / ymax) * ph;

      const cid = `${mountId}-c${idx}`;
      let svg = `<defs><clipPath id="${cid}"><rect x="${m.l}" y="${m.t - 4}" width="${pw + 5}" height="${ph + 8}"/></clipPath></defs>`;

      // Clean title (avoid double parentheses on 16-layer ResNet)
      const isD16 = P.id === 'ant_hardest_d16';
      const titleMain = isD16 ? 'AntHardestMaze · 16-layer' : P.title;
      const titleSub = isD16 ? ` (${xmax}${xUnit}, HSP vs. M=5)` : ` (${xmax}${xUnit})`;
      svg += `<text class="ttl" x="${m.l}" y="14">${titleMain}<tspan class="tsub">${titleSub}</tspan></text>`;

      for (const v of yt) {
        const yy = Y(v).toFixed(1);
        svg += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${yy}" y2="${yy}"/>`;
        svg += `<text x="${m.l - 7}" y="${(+yy + 3.6).toFixed(1)}" text-anchor="end">${Math.round(v * 100)}%</text>`;
      }
      for (const v of xt) {
        const xx = X(v).toFixed(1);
        if (v > 0 && v < xmax) svg += `<line class="grid" x1="${xx}" x2="${xx}" y1="${m.t}" y2="${H - m.b}"/>`;
        const anchor = v === 0 ? 'start' : v === xmax ? 'end' : 'middle';
        svg += `<text x="${xx}" y="${H - m.b + 14}" text-anchor="${anchor}">${v === 0 ? '0' : v + xUnit}</text>`;
      }
      if (showX) svg += `<text x="${m.l + pw / 2}" y="${H - 4}" text-anchor="middle">Env steps</text>`;
      if (showY) svg += `<text transform="translate(11 ${m.t + ph / 2}) rotate(-90)" text-anchor="middle">Success</text>`;

      svg += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/>`;
      svg += `<line class="axis" x1="${m.l}" y1="${m.t}" x2="${m.l}" y2="${H - m.b}"/>`;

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
      const ends = [];
      for (const s of vis) {
        const st = styles[s.key];
        const lk = strokeFor(st, focusKey);
        const pts = s.x.map((xv, i) => `${i ? 'L' : 'M'}${X(xv).toFixed(1)} ${Y(s.mu[i]).toFixed(1)}`).join('');
        svg += `<path class="mu" d="${pts}" stroke="${lk.col}" stroke-width="${lk.w}" opacity="${lk.op}"${st.dash ? ` stroke-dasharray="${st.dash}"` : ''}/>`;
        if (s.x.length) {
          const lx = X(s.x[s.x.length - 1]);
          const ly = Y(s.mu[s.mu.length - 1]);
          const pct = Math.round(s.mu[s.mu.length - 1] * 100);
          if (st.tier >= 1 || s.key === focusKey) {
            svg += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="${st.tier === 2 ? 3.2 : 2.5}" fill="${st.tier === 2 ? st.c : 'var(--bg)'}" stroke="${st.tier === 2 ? 'var(--bg)' : st.c}" stroke-width="${st.tier === 2 ? 1.2 : 1.3}" opacity="${lk.op}"/>`;
          }
          if (labelAll || st.tier >= 1 || s.key === focusKey) {
            ends.push({ y: ly, text: `${st.short} ${pct}%`, c: lk.col, bold: st.tier === 2 || s.key === focusKey, op: Math.max(lk.op, 0.78) });
          }
        }
      }
      svg += `<line class="xh" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H - m.b}" style="display:none"/>`;
      svg += `</g>`;

      // Direct right-margin end labels (collision-free)
      spread(ends, 13, m.t + 6, H - m.b - 4);
      for (const l of ends) {
        svg += `<text class="end" x="${(W - m.r + 7).toFixed(1)}" y="${(l.y + 3.5).toFixed(1)}" style="fill:${l.c};opacity:${l.op};font-weight:${l.bold ? 600 : 400}">${l.text}</text>`;
      }

      const svgEl = el.querySelector('svg');
      svgEl.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svgEl.innerHTML = svg;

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
          return `<div style="color:${st.c};font-weight:${st.tier === 2 ? 600 : 400}">${st.label}: ${Math.round(s.mu[bi] * 100)}%</div>`;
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
    const drawAllSingle = () => {
      drawUtd(document.getElementById('utd-panel'), HSP_CURVES.utd);
      drawFailures(document.getElementById('fail-panel'), HSP_CURVES.failures);
      drawWidth(document.getElementById('width-panel'), HSP_CURVES.width);
    };
    drawAllSingle();
    let tSingle;
    window.addEventListener('resize', () => { clearTimeout(tSingle); tSingle = setTimeout(drawAllSingle, 80); });

    if (document.getElementById('manip-mult')) {
      buildMultiples('manip-mult', 'manip-legend', HSP_CURVES.manip, MANIP_STYLE, 'k', false);
    }
    if (document.getElementById('jax-mult')) {
      const jaxHeadline = HSP_CURVES.jax.filter(p => p.id === 'ant_push' || p.id === 'ant_hardest_d16');
      buildMultiples('jax-mult', 'jax-legend', jaxHeadline, JAX_STYLE, 'M', true);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}
