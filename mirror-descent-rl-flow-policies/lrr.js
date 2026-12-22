// LRR page: aggregate learning curves and the stability chart, computed from results.js (RESULTS) the way the
// paper's docs/paper/figures.py computes benchmarks_figure and the teaser's panel (b).
{
  const VEL = 'LRR, velocity scale';
  const GRID = Array.from({ length: 25 }, (_, i) => (i + 1) / 25);  // np.linspace(0, 1, 26)[1:]
  const DASH = { fpopp: '6 3', fpo: '6 2.5 1.5 2.5', dppo: '4 1.5 1.5 1.5 1.5 1.5', reinflow: '1.5 1.5', gaussian: '3 2' };
  // marker at each line's last point: o circle, d diamond, t triangle, s square, v down triangle (filled for LRR)
  const METHOD = {
    lrr: { label: 'LRR', c: 'var(--accent)', mk: 'o' },
    fpopp: { label: 'FPO++', c: 'var(--fpopp)', mk: 'd' },
    fpo: { label: 'FPO', c: 'var(--fpo)', mk: 't' },
    dppo: { label: 'DPPO', c: 'var(--dppo)', mk: 's' },
    reinflow: { label: 'ReinFlow', c: 'var(--reinflow)', mk: 'o' },
    gaussian: { label: 'Gaussian PPO', c: 'var(--gauss)', mk: 'v' }
  };
  const ORDER = Object.keys(METHOD);

  // ---- data: a panel is a list of tasks, each with its page method names per paper method
  const bench = n => RESULTS.benchmarks.find(b => b.name == n);
  const tier = (b, t) => bench(b).tiers.find(T => T.name == t).tasks;
  const flat = b => { const B = bench(b); return B.tiers ? B.tiers.flatMap(T => T.tasks) : B.tasks; };
  const pick = (t, names) => {
    for (const n of [].concat(names)) { const m = t.methods.find(x => x.name == n); if (m) return m; }
  };

  // One run: x as a fraction of the budget; score null while unfinished. Scratch suites: finished once diverged, scored
  // (the page's final value, which Factory logs past its sparse curve) or at 95% of the budget. Fine-tuning: a failed run (cross on the page) scores 0, and a
  // run its trainer stopped early is read at the stop, as the page's fine-tuning caption states.
  function runsOf(t, m, how) {
    const out = [];
    (m.runs || []).forEach((r, j) => {
      if (!r.length) return;
      const div = !!(m.div && m.div[j]), stop = !!(m.stopped && m.stopped[j]);
      const k = how.unit || 1, x = r.map(p => p[0] / t.budget), y = r.map(p => p[1] / k);
      let score;
      if (how.ft) {
        const end = div || stop || r[r.length - 1][0] >= 0.95 * (t.budget - 1);
        score = div ? 0 : end ? y[y.length - 1] : null;
      } else {
        const fin = m.final && m.final[j] != null, end = div || fin || x[x.length - 1] >= 0.94;
        const f = fin ? m.final[j] / (how.final || 1) : div ? 0 : y[y.length - 1];
        score = end ? f : null;
      }
      out.push({ x, y, score, runaway: div });
    });
    return out;
  }
  const done = rs => rs.filter(r => r.score !== null);

  function suite(entries, how) {
    const runs = {};
    for (const [t, names] of entries)
      for (const [key, n] of Object.entries(names)) {
        const m = pick(t, n);
        if (m) (runs[key] ||= {})[t.name] = runsOf(t, m, how);
      }
    return runs;
  }

  // ---- statistics (figures.py: trace, IQM, stratified bootstrap)
  function interp(g, xs, ys) {
    if (g <= xs[0]) return ys[0];
    for (let i = 1; i < xs.length; i++) if (g <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (g - xs[i - 1]) / (xs[i] - xs[i - 1] || 1);
    return ys[ys.length - 1];
  }
  const trace = r => GRID.map(g => g > r.x[r.x.length - 1] ? r.score : interp(g, r.x, r.y));
  const liveTrace = r => r.score !== null ? trace(r) : GRID.map(g => g > r.x[r.x.length - 1] ? NaN : interp(g, r.x, r.y));
  const iqm = v => {
    const s = [...v].sort((a, b) => a - b), c = Math.floor(0.25 * s.length), m = s.slice(c, s.length - c);
    return m.reduce((a, b) => a + b, 0) / m.length;
  };
  let seed = 0;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pct = (v, q) => { const s = [...v].sort((a, b) => a - b), i = q * (s.length - 1), lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
  const REPS = 400;
  function bootIqm(cols) {
    seed = 0;
    const out = [];
    for (let b = 0; b < REPS; b++) out.push(iqm(cols.flatMap(c => c.map(() => c[Math.floor(rand() * c.length)]))));
    return [pct(out, 0.025), pct(out, 0.975)];
  }

  // A pooled suite's IQM curves (suite_curves with complete=True). Live suites (fine-tuning, Factory) pool every run
  // that reached a point; a method drawn only with a run on every pooled task. Elsewhere a curve stops where over half
  // its runs had diverged, at a cross; a method without a finished run on every task shows only that cross when over
  // half its runs diverged (best_relative_curves' rule).
  function suiteCurves(runs, live) {
    const tasks = Object.keys(runs.lrr || {}).filter(t => live ? runs.lrr[t].length : done(runs.lrr[t]).length);
    const out = [];
    for (const key of ORDER) {
      const R = runs[key];
      if (!R) continue;
      const have = tasks.filter(t => done(R[t] || []).some(r => r.x.length));
      if (have.length != tasks.length) { crossOnly(key, tasks.flatMap(t => R[t] || []), out); continue; }
      let mu = [], lo = [], hi = [];
      if (live) {
        const tr = tasks.map(t => R[t].map(liveTrace));
        for (let k = 0; k < GRID.length; k++) {
          const cols = tr.map(rs => rs.map(y => y[k]).filter(Number.isFinite));
          if (cols.some(c => !c.length)) break;
          const [a, b] = bootIqm(cols);
          mu.push([GRID[k], iqm(cols.flat())]); lo.push(a); hi.push(b);
        }
        out.push({ key, mu, lo, hi });
        continue;
      }
      const tr = tasks.map(t => done(R[t]).map(trace));
      for (let k = 0; k < GRID.length; k++) {
        const cols = tr.map(rs => rs.map(y => y[k]));
        const [a, b] = bootIqm(cols);
        mu.push([GRID[k], iqm(cols.flat())]); lo.push(a); hi.push(b);
      }
      const ends = tasks.flatMap(t => done(R[t]).map(r => r.runaway ? r.x[r.x.length - 1] : Infinity));
      const gone = GRID.findIndex(g => ends.filter(e => e <= g).length / ends.length > 0.5);
      let cross;
      if (gone >= 0) {
        const k = Math.max(gone - 1, 0);
        [mu, lo, hi] = [mu.slice(0, k + 1), lo.slice(0, k + 1), hi.slice(0, k + 1)];
        cross = mu[k];
      }
      out.push({ key, mu, lo, hi, cross });
    }
    return out;
  }
  function crossOnly(key, rs, out) {
    const ends = rs.map(r => r.runaway ? r.x[r.x.length - 1] : Infinity).sort((a, b) => a - b);
    if (rs.length && ends.filter(Number.isFinite).length / rs.length > 0.5)
      out.push({ key, mu: [], cross: [Math.min(ends[Math.floor(rs.length / 2)], 1), 0] });
  }

  // Raw-reward suites (best_relative_curves): mean over tasks of each method's mean curve as a share of the best
  // method's final mean on that task, for methods finished on every task.
  function bestRelative(runs, tasks) {
    const all = Object.keys(runs.lrr || {});
    tasks = tasks ? all.filter(tasks) : all;
    const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
    const keys = ORDER.filter(k => runs[k] && tasks.every(t => done(runs[k][t] || []).length));
    const best = Object.fromEntries(tasks.map(t => [t, Math.max(...keys.map(k => mean(done(runs[k][t]).map(r => r.score))))]));
    const out = [];
    for (const key of ORDER) {
      if (!runs[key]) continue;
      if (!keys.includes(key)) { crossOnly(key, tasks.flatMap(t => runs[key][t] || []), out); continue; }
      const cols = tasks.map(t => done(runs[key][t]).map(r => trace(r).map(v => Number.isFinite(v) ? v / best[t] : 0)));
      const line = cs => GRID.map((_, k) => mean(cs.map(c => Math.max(mean(c.map(y => y[k])), 0))));
      seed = 0;
      const boot = Array.from({ length: REPS }, () => line(cols.map(c => c.map(() => c[Math.floor(rand() * c.length)]))));
      const mu = line(cols);
      out.push({ key, mu: GRID.map((g, k) => [g, mu[k]]), lo: GRID.map((_, k) => pct(boot.map(b => b[k]), 0.025)),
                 hi: GRID.map((_, k) => pct(boot.map(b => b[k]), 0.975)) });
    }
    return out;
  }

  // ---- panels (benchmarks_figure: from scratch on top, fine-tuning below; step budgets are in the captions)
  const msN = { lrr: VEL, gaussian: 'Gaussian PPO', fpo: 'FPO', fpopp: 'FPO++, PickCube retune (lr 3e-4, clip 0.2)' };
  const dmcN = { lrr: VEL, gaussian: 'Gaussian PPO (lr 1e-3, clip 0.2)', fpo: 'FPO, running normalizer', fpopp: 'FPO++, running normalizer' };
  const isaacN = { lrr: VEL, gaussian: 'Gaussian PPO', fpo: "FPO loss in FPO++'s trainer", fpopp: 'FPO++ (released settings)' };
  const facN = { lrr: VEL, gaussian: 'Gaussian PPO', fpopp: 'FPO++ (released settings)' };
  const fppN = { lrr: VEL, fpopp: 'FPO++ (official code)', reinflow: "ReinFlow in FPO++'s trainer", dppo: "DPPO in FPO++'s trainer" };
  const dppoN = { lrr: VEL, dppo: 'DPPO', reinflow: "ReinFlow in DPPO's trainer", fpopp: "FPO++ loss in DPPO's fine-tuning setup" };
  const rfN = { lrr: VEL, reinflow: 'ReinFlow', dppo: "DPPO in ReinFlow's trainer", fpo: ['FPO', "FPO loss in ReinFlow's fine-tuning setup"],
                fpopp: ["FPO++ loss in ReinFlow's fine-tuning setup", 'FPO++'] };
  const each = (ts, names) => ts.map(t => [t, names]);
  const isaacRuns = () => suite(each(tier('Isaac Lab', 'FPO++ locomotion'), isaacN), {});
  // a figure's one callout: an arrow to LRR's last point with the headline reading, from the plotted curves
  const last = (S, k) => { const s = S.find(x => x.key == k && x.mu.length); return s && s.mu[s.mu.length - 1][1]; };
  const PANELS = {
    scratch: [
      { title: 'ManiSkill3', y: 'success (%)', curves: () => suiteCurves(suite(each(tier('ManiSkill', 'Standard benchmark'), msN), { final: 100 })) },
      { title: 'DM Control', y: 'return / 1000', raw: 1, curves: () => suiteCurves(suite(each(flat('DM Control'), dmcN), { unit: 1000, final: 1000 })),
        note: (S, f) => { const o = ['fpo', 'fpopp'].filter(k => last(S, k) != null).map(k => `${METHOD[k].label} ${f(last(S, k))}`);
          return [[`LRR ${f(last(S, 'lrr'))} at the end`, o.join(', ')], [`LRR ${f(last(S, 'lrr'))}`, ...o]]; } },
      { title: 'Locomotion', y: '% of best return', curves: () => { const R = isaacRuns(); return bestRelative(R, t => done(R.gaussian[t] || []).length); } },
      { title: 'Assembly', y: 'success (%)', curves: () => suiteCurves(suite(each(tier('Isaac Lab', 'Factory assembly'), facN), { final: 100 }), true) }
    ],
    finetune: [
      { title: 'Robomimic + DexMG', y: 'success (%)', curves: () => suiteCurves(suite(each(flat('Robomimic + DexMimicGen'), fppN), { ft: 1 }), true),
        note: (S, f) => { const s = S.find(x => x.key == 'lrr'); const t = `LRR ${f(s.mu[0][1])} \u2192 ${f(last(S, 'lrr'))}`; return [[t, 'over fine-tuning'], [t, 'over', 'fine-tuning']]; } },
      { title: 'Robomimic, state', y: 'success (%)', curves: () => suiteCurves(suite(each(tier('DPPO benchmark', 'Robomimic (state)'), dppoN), { ft: 1 }), true) },
      { title: 'Kitchen + Robomimic', y: 'success (%)', curves: () => suiteCurves(suite(each([...tier('ReinFlow benchmark', 'Franka Kitchen'), ...tier('ReinFlow benchmark', 'Robomimic')], rfN), { ft: 1 }), true) },
      { title: 'Gym locomotion', y: '% of best return', curves: () => bestRelative(suite(each(tier('ReinFlow benchmark', 'Gym locomotion'), rfN), { ft: 1 })) }
    ]
  };

  // ---- drawing, after the HSP page's figures: LRR bold with a filled end marker, each baseline in its own colour, dash
  // and end-marker shape; lettered bold titles; light grid both ways; labels at the line ends; one arrow callout per figure
  const ctx = document.createElement('canvas').getContext('2d');
  const FONT = getComputedStyle(document.body).fontFamily;
  const textW = (s, fs, b) => { ctx.font = (b ? '600 ' : '') + fs + 'px ' + FONT; return ctx.measureText(s).width; };
  let clipN = 0;
  function ticks(lo, hi) {
    const steps = [1, 2, 2.5, 5, 10];
    let p = 10 ** Math.floor(Math.log10((hi - lo) / 8)), k = 0;
    const at = () => {
      const s = steps[k] * p, a = Math.ceil(lo / s - 1e-9) * s;
      return Array.from({ length: Math.floor((hi - a) / s + 1e-9) + 1 }, (_, i) => +(a + i * s).toPrecision(12));
    };
    let t = at();
    while (t.length > 5) { if (++k == steps.length) { k = 0; p *= 10; } t = at(); }
    return t;
  }
  const marker = (k, x, y, c, ours, r = 3) => {
    const st = `fill="${ours ? c : 'var(--bg)'}" stroke="${ours ? 'var(--bg)' : c}" stroke-width="${ours ? 1 : 1.3}"`, f = v => v.toFixed(1);
    if (k == 'o') return `<circle cx="${f(x)}" cy="${f(y)}" r="${ours ? r + 0.8 : r}" ${st}/>`;
    if (k == 's') return `<rect x="${f(x - r + 0.4)}" y="${f(y - r + 0.4)}" width="${2 * r - 0.8}" height="${2 * r - 0.8}" ${st}/>`;
    if (k == 't') return `<path d="M${f(x)} ${f(y - r - 0.6)}l${r + 0.3} ${2 * r}h${-2 * r - 0.6}z" ${st}/>`;
    if (k == 'v') return `<path d="M${f(x)} ${f(y + r + 0.6)}l${r + 0.3} ${-2 * r}h${-2 * r - 0.6}z" ${st}/>`;
    return `<path d="M${f(x)} ${f(y - r - 0.4)}l${r + 0.4} ${r + 0.4}l${-r - 0.4} ${r + 0.4}l${-r - 0.4} ${-r - 0.4}z" ${st}/>`;
  };
  const swatch = s => `<svg class="sw" width="22" height="10" aria-hidden="true"><line x1="1" y1="5" x2="21" y2="5" stroke="${s.c}" stroke-width="${s.w}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>${marker(s.mk, 11, 5, s.c, s.cur, 2.6)}</svg>`;
  const look = key => ({ ...METHOD[key], dash: DASH[key], w: key == 'lrr' ? 2.4 : 1.5, cur: key == 'lrr' });

  // Spread labels (in the order of their line ends) at least `gap` apart inside [lo, hi]: neighbours that collide
  // split the difference until none do, then a pass down and a pass up make the spacing exact.
  function spread(ls, gap, lo, hi) {
    for (let it = 0; it < 200; it++) {
      let moved = false;
      for (let i = 1; i < ls.length; i++) {
        const d = ls[i].y - ls[i - 1].y;
        if (d < gap - 0.01) { ls[i - 1].y -= (gap - d) / 2; ls[i].y += (gap - d) / 2; moved = true; }
      }
      ls.forEach(l => { l.y = Math.max(lo, Math.min(hi, l.y)); });
      if (!moved) break;
    }
    for (let i = 1; i < ls.length; i++) ls[i].y = Math.max(ls[i].y, ls[i - 1].y + gap);
    for (let i = ls.length - 2; i >= 0; i--) ls[i].y = Math.min(ls[i].y, ls[i + 1].y - gap);
  }

  function plot(el, P, series, show, letter) {
    const W = el.clientWidth, H = el.clientHeight, fs = 11, raw = P.raw;
    let y0 = 0, y1 = 1, yt = [0, 0.25, 0.5, 0.75, 1];
    if (raw) {
      const ys = series.flatMap(s => s.mu.map(q => q[1]).concat(s.hi || []));
      y1 = Math.max(...ys) * 1.06; yt = ticks(0, y1);
    }
    const lab = v => raw ? +v.toFixed(2) + '' : Math.round(v * 100) + '';
    const fv = v => raw ? v.toFixed(2) : Math.round(v * 100) + '%';
    const G = P.grid || GRID;
    const m = { l: (show.yn ? fs + 14 : 10) + Math.max(...yt.map(v => textW(lab(v), fs))), r: 8, t: P.title ? 24 : 10, b: (fs + 8) + (show.xn ? fs + 6 : 0) };
    const X = v => m.l + v * (W - m.l - m.r);
    const Y = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    const id = 'clip' + (++clipN);
    let g = `<defs><clipPath id="${id}"><rect x="${m.l}" y="${m.t - 3}" width="${Math.max(0, W - m.l - m.r + 3)}" height="${H - m.t - m.b + 6}"/></clipPath>` +
      `<marker id="${id}a" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0.5L8 4L0 7.5z" fill="var(--accent)"/></marker></defs>`;
    if (P.title) {
      const ttl = `${letter} ${P.title}`, sub = [` (${P.ntasks} tasks)`, ` (${P.ntasks})`, ''].find(t => textW(ttl, 12, 1) + textW(t, 12) < W - 4);
      g += `<text class="ttl" x="2" y="13">${ttl}<tspan class="tsub">${sub}</tspan></text>`;
    }
    g += yt.map(v => `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="tick" x="${m.l - 6}" y="${(Y(v) + fs * 0.35).toFixed(1)}" text-anchor="end">${lab(v)}</text>`).join('');
    g += [0.25, 0.5, 0.75].map(f => `<line class="grid" x1="${X(f).toFixed(1)}" x2="${X(f).toFixed(1)}" y1="${m.t - 3}" y2="${H - m.b}"/>`).join('');
    g += [0, 0.5, 1].map(f => `<text class="tick" x="${X(f).toFixed(1)}" y="${H - m.b + fs + 3}" text-anchor="${['start', 'middle', 'end'][f * 2]}">${f * 100}</text>`).join('');
    if (show.xn) g += `<text class="ax" x="${(m.l + W - m.r) / 2}" y="${H - 5}" text-anchor="middle">${P.x || 'env steps (% of budget)'}</text>`;
    if (show.yn) g += `<text class="ax" transform="translate(${fs + 2} ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${P.y}</text>`;
    g += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/><line class="axis" x1="${m.l}" y1="${m.t - 3}" x2="${m.l}" y2="${H - m.b}"/><g clip-path="url(#${id})">`;
    const path = p => p.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');
    const live = series.filter(s => s.mu.length);
    live.forEach(s => {
      if (!s.lo) return;
      const up = s.mu.map((q, i) => [q[0], s.hi[i]]), dn = s.mu.map((q, i) => [q[0], s.lo[i]]).reverse();
      g += `<path class="band" d="${path(up)}L${dn.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L')}Z" fill="${s.c}" style="opacity:${s.cur ? 0.26 : 0.1}"/>`;
    });
    [...live].reverse().forEach(s => {
      g += `<path class="mu" d="${path(s.mu)}" stroke="${s.c}" stroke-width="${s.w}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>`;
    });
    g += '</g>';
    series.forEach(s => {
      if (!s.cross) return;
      const x = X(s.cross[0]), y = Y(s.cross[1]);
      g += `<path class="dv" d="M${(x - 3.5).toFixed(1)} ${(y - 3.5).toFixed(1)}L${(x + 3.5).toFixed(1)} ${(y + 3.5).toFixed(1)}M${(x - 3.5).toFixed(1)} ${(y + 3.5).toFixed(1)}L${(x + 3.5).toFixed(1)} ${(y - 3.5).toFixed(1)}" stroke="${s.c}"/>`;
    });
    // end markers (LRR on top) and labels. A line ending at the right edge is labelled right-aligned just left of its end
    // marker, one that stops early (or only a cross) beside its last point; labels sit above their line's end and
    // are spread apart vertically inside the plot, keeping the order of the line ends.
    [...live].reverse().forEach(s => { const q = s.mu[s.mu.length - 1]; if (!s.cross) g += marker(s.mk, X(q[0]), Y(q[1]), s.c, s.cur); });
    const pts = live.flatMap(s => s.mu.flatMap((p, i) => i ? [0.25, 0.5, 0.75, 1].map(f => [X(s.mu[i - 1][0] + f * (p[0] - s.mu[i - 1][0])), Y(s.mu[i - 1][1] + f * (p[1] - s.mu[i - 1][1]))]) : [[X(p[0]), Y(p[1])]]));
    const covered = (x, y, w, h) => pts.filter(([a, b]) => a > x - 2 && a < x + w + 2 && b > y - 2 && b < y + h + 2).length;
    const lo = m.t + fs - 2, hi = H - m.b - 4;
    const labs = series.map(s => {
      const q = s.cross || s.mu[s.mu.length - 1], x = X(q[0]), y = Y(q[1]), w = textW(s.label, fs, s.cur);
      const right = x + 7 + w > W - m.r, x0 = right ? x - 7 - w : x + 7;
      return { s, w, x0, y: y - 5, right };
    });
    // right-edge labels form one column; a label beside an early end stays at its point
    spread(labs.filter(l => l.right).sort((a, b) => a.y - b.y || (a.s.cur ? -1 : 1)), fs + 1, lo, hi);
    // the callout: the first layout of its text that fits a spot free of labels and nearly free of curves (else the
    // best spot of the last layout), with an arrow from it to LRR's last point
    const lrr = live.find(s => s.cur);
    if (P.note && lrr) {
      const q = lrr.mu[lrr.mu.length - 1], tx = X(q[0]), ty = Y(q[1]);
      const marks = series.filter(s => !s.cur).map(s => { const p = s.cross || s.mu[s.mu.length - 1]; return [X(p[0]), Y(p[1])]; });
      let best;
      for (const lines of P.note(series, fv)) {
        const bw = Math.max(...lines.map((t, i) => textW(t, fs, i == 0))), bh = 13 * lines.length;
        const L = m.l + 6, R = Math.max(L, W - m.r - 4 - bw), T = m.t + 2, B = Math.max(T, H - m.b - 6 - bh);
        const cost = ([x, y]) => {
          const hit = covered(x - 2, y - 2, bw + 4, bh + 4);
          const lab = labs.filter(l => l.x0 < x + bw + 6 && l.x0 + l.w > x - 6 && l.y > y - 5 && l.y - fs < y + bh + 5).length;
          const ex = Math.max(x, Math.min(tx, x + bw)), ey = Math.max(y, Math.min(ty, y + bh)), d = Math.hypot(tx - ex, ty - ey);
          // what the arrow crosses: curve points and labels along it, short of its tip
          const n = Math.max(1, Math.floor((d - 10) / 4)), along = Array.from({ length: n }, (_, i) => [ex + (tx - ex) * i / n * (d - 10) / (d || 1), ey + (ty - ey) * i / n * (d - 10) / (d || 1)]);
          const cross = along.filter(([a, b]) => pts.some(([u, v]) => Math.abs(u - a) < 3 && Math.abs(v - b) < 3)).length +
            5 * labs.filter(l => along.some(([a, b]) => a > l.x0 - 2 && a < l.x0 + l.w + 2 && b > l.y - fs && b < l.y + 2)).length +
            20 * marks.filter(([u, v]) => along.some(([a, b]) => Math.hypot(u - a, v - b) < 8) || (u > x - 6 && u < x + bw + 6 && v > y - 6 && v < y + bh + 6)).length;
          return hit * 10 + lab * 100 + cross * 5 + (x + bw > W - m.r ? 100 : 0) + (d < 18 ? 50 : 0) + d / 8;
        };
        const cands = [];
        for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) cands.push([L + (R - L) * i / 8, T + (B - T) * j / 8]);
        const at = cands.reduce((a, b) => cost(b) < cost(a) ? b : a);
        if (!best || cost(at) < best.c) best = { lines, bw, bh, at, c: cost(at) };
        if (best.c < 60) break;
      }
      const { lines, bw, bh, at: [bx, by] } = best;
      const ex = Math.max(bx, Math.min(tx, bx + bw)), ey = Math.max(by, Math.min(ty, by + bh)), dl = Math.hypot(tx - ex, ty - ey) || 1;
      const sx = ex + (tx - ex) * 3 / dl, sy = ey + (ty - ey) * 3 / dl, hx = tx - (tx - ex) * 6 / dl, hy = ty - (ty - ey) * 6 / dl;
      g += `<path class="note-ln" d="M${sx.toFixed(1)} ${sy.toFixed(1)}L${hx.toFixed(1)} ${hy.toFixed(1)}" marker-end="url(#${id}a)"/>`;
      g += `<text class="note" x="${bx.toFixed(1)}" y="${(by + fs - 1).toFixed(1)}">${lines.map((t, i) => `<tspan x="${bx.toFixed(1)}" dy="${i ? 13 : 0}"${i ? ' style="font-weight:400"' : ''}>${t}</tspan>`).join('')}</text>`;
    }
    labs.forEach(({ s, y, x0 }) => { y = Math.max(lo, Math.min(hi, y)); g += `<text class="end" x="${x0.toFixed(1)}" y="${y.toFixed(1)}" style="fill:${s.c}${s.cur ? ';font-weight:600' : ''}">${s.label}</text>`; });
    g += `<line class="xh" y1="${m.t}" y2="${H - m.b}" visibility="hidden"/><rect x="${m.l}" y="0" width="${Math.max(0, W - m.l - m.r)}" height="${H}" fill="transparent"/>`;
    el.querySelector('svg').innerHTML = g;

    const tip = el.querySelector('.tip'), xh = el.querySelector('.xh');
    el.onpointermove = e => {
      if (!live.length) return;
      const r = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - r.left - m.l) / (W - m.l - m.r)));
      const k = G.reduce((b, v, i) => Math.abs(v - x) < Math.abs(G[b] - x) ? i : b, 0), sx = G[k];
      const rows = live.filter(s => s.mu[k]);
      xh.setAttribute('x1', X(sx)); xh.setAttribute('x2', X(sx)); xh.setAttribute('visibility', 'visible');
      tip.innerHTML = `<div style="font-weight:600;margin-bottom:2px">${Math.round(sx * 100)}% of budget</div>` + rows.map(s => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${swatch(s)}${s.label}</span><b>${fv(s.mu[k][1])}</b></div>`).join('');
      tip.style.display = 'block';
      tip.style.left = (X(sx) + 10 + tip.offsetWidth > W - 4 ? Math.max(4, X(sx) - 10 - tip.offsetWidth) : X(sx) + 10) + 'px';
      tip.style.top = m.t + 'px';
    };
    el.onpointerleave = () => { tip.style.display = 'none'; xh.setAttribute('visibility', 'hidden'); };
  }

  const cache = {};
  function drawFig(name) {
    const box = document.getElementById(name + '-mult');
    if (!box) return;
    const P = PANELS[name];
    const data = cache[name] ||= P.map(p => {
      const s = p.curves();
      return s.map(x => ({ ...x, ...look(x.key) }));
    });
    box.style.gridTemplateColumns = 'repeat(2,minmax(0,1fr))';
    box.innerHTML = P.map((_, i) => `<div class="curve-panel" id="${name}${i}"><svg></svg><div class="tip"></div></div>`).join('');
    P.forEach((p, i) => plot(document.getElementById(name + i), p, data[i], { xn: i >= 2, yn: i % 2 == 0 || p.y != P[i - 1].y }, `(${'abcd'[i]})`));
    const keys = ORDER.filter(k => data.some(s => s.some(x => x.key == k && x.mu.length)));
    const crossed = data.some(s => s.some(x => x.cross));
    document.getElementById(name + '-legend').innerHTML = keys.map(k => `<b${k == 'lrr' ? ' class="ours"' : ''}>${swatch(look(k))}${METHOD[k].label}</b>`).join('') +
      (crossed ? '<b><svg class="sw" width="20" height="8" aria-hidden="true"><path class="dv" d="M6 1L14 7M6 7L14 1" stroke="currentColor"/></svg>over half the runs diverged</b>' : '');
  }
  // task count per panel, as in the paper's panel titles
  const count = {
    scratch: [tier('ManiSkill', 'Standard benchmark').length, flat('DM Control').length, tier('Isaac Lab', 'FPO++ locomotion').length, tier('Isaac Lab', 'Factory assembly').length],
    finetune: [flat('Robomimic + DexMimicGen').length, tier('DPPO benchmark', 'Robomimic (state)').length,
               tier('ReinFlow benchmark', 'Franka Kitchen').length + tier('ReinFlow benchmark', 'Robomimic').length, tier('ReinFlow benchmark', 'Gym locomotion').length]
  };
  for (const k in PANELS) PANELS[k].forEach((p, i) => { p.ntasks = count[k][i]; });

  // ---- stability (teaser panel (b)): % of a method's finished from-scratch runs not yet diverged at each budget
  // fraction, averaged over the suites it ran on. A diverged run's curve ends at its divergence, so its divergence time
  // is its last point over the budget (0 without points); a run that never diverged never drops.
  const STAB = Array.from({ length: 101 }, (_, i) => i / 100);
  const SK = ['lrr', 'fpopp', 'fpo'];
  function stableShare() {
    const S = [
      ['ManiSkill3', each(tier('ManiSkill', 'Standard benchmark'), msN)],
      ['ManiSkill3, extended', each(tier('ManiSkill', 'Speedrun tasks').filter(t => ['TriFinger', 'TwoRobotStack', 'Humanoid walk', 'G1 stand'].includes(t.name)), msN)],
      ['Factory assembly', each(tier('Isaac Lab', 'Factory assembly'), facN)],
      ['Isaac Lab locomotion', each(tier('Isaac Lab', 'FPO++ locomotion'), isaacN)],
      ['GenPO tasks', each(tier('Isaac Lab', 'GenPO tasks'), facN)],
      ['DM Control', each(flat('DM Control'), dmcN)],
      ['MuJoCo', each(flat('MuJoCo'), { lrr: VEL, fpo: 'FPO loss, shared CPU setting (lr 1e-3, clip 0.02)', fpopp: 'FPO++ loss, shared CPU setting (lr 1e-3, clip 0.5)' })],
      ['G1 motion tracking', each(tier('Isaac Lab', 'G1 motion tracking'), facN)]
    ];
    const per = Object.fromEntries(SK.map(k => [k, []])), info = Object.fromEntries(SK.map(k => [k, []]));
    for (const [label, entries] of S)
      for (const k of SK) {
        const t = [];
        for (const [task, names] of entries) {
          const m = names[k] && pick(task, names[k]);
          if (!m) continue;
          runsOf(task, m, {}).filter(r => r.score !== null).forEach(r => t.push(r.runaway ? r.x[r.x.length - 1] : Infinity));
          (m.runs || []).forEach((r, j) => { if (!r.length && m.div && m.div[j]) t.push(0); });
        }
        if (!t.length) continue;
        per[k].push(STAB.map(g => t.filter(v => v > g).length / t.length));
        info[k].push(`${label} ${t.filter(Number.isFinite).length}/${t.length}`);
      }
    return SK.filter(k => per[k].length).map(k => {
      const mu = STAB.map((g, i) => [g, per[k].reduce((a, p) => a + p[i], 0) / per[k].length]);
      return { key: k, mu, n: per[k].length, info: info[k], ...look(k) };
    });
  }
  let stab;
  function drawStable() {
    const box = document.getElementById('stabchart');
    if (!box) return;
    stab ||= stableShare();
    box.innerHTML = `<div class="chart-head"><strong>Runs still stable (%)</strong><span class="chart-sub">share of finished from-scratch runs not yet diverged, averaged over suites</span></div>` +
      `<div class="curve-panel"><svg></svg><div class="tip"></div></div>`;
    const note = (S, f) => { const o = S.filter(s => !s.cur).map(s => `${s.label} ${f(last(S, s.key))}`);
      return [[`${f(last(S, 'lrr'))} of LRR runs stay stable`, o.join(', ')], [`LRR ${f(last(S, 'lrr'))} stable`, ...o]]; };
    plot(box.querySelector('.curve-panel'), { y: 'runs still stable (%)', x: 'training budget (%)', grid: STAB, note }, stab, { xn: 1, yn: 1 });
    box.setAttribute('aria-label', 'Share of from-scratch runs still stable across the training budget, averaged over suites. ' +
      stab.map(s => `${s.label}: ${Math.round(100 * s.mu[s.mu.length - 1][1])}% stable at the end over ${s.n} suites (diverged/finished: ${s.info.join(', ')})`).join('; '));
  }

  // Lazy-load and auto-play clips as they scroll into view.
  {
    const vs = document.querySelectorAll('video[data-src]');
    const go = v => { if (!v.src) { v.src = v.dataset.src; v.play().catch(() => {}); } };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (e.isIntersecting) { go(e.target); io.unobserve(e.target); }
      }), { rootMargin: '200px' });
      vs.forEach(v => io.observe(v));
    } else vs.forEach(go);
  }

  drawStable();
  { const box = document.getElementById('stabchart'); let w = box && box.clientWidth;
    if (box) new ResizeObserver(() => { if (box.clientWidth != w) { w = box.clientWidth; drawStable(); } }).observe(box); }
  for (const name of ['scratch', 'finetune']) {
    const box = document.getElementById(name + '-mult');
    if (!box) continue;
    drawFig(name);
    let w = box.clientWidth;
    new ResizeObserver(() => { if (box.clientWidth != w) { w = box.clientWidth; drawFig(name); } }).observe(box);
  }
}
