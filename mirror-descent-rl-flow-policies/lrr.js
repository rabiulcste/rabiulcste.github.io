// LRR page: benchmark tabs, learning curves and final-score tables (data in results.js).
// Final-score headers stack the method (all-caps) over its variant so columns stay compact.
const hd = s => {  // leading acronym words as the header, the rest (setting) on a muted second line
  const w = s.replace(/[()]/g, '').split(' ');
  const k = w.findIndex(x => !/^[A-Z+]+,?$/.test(x));
  return k > 0 ? `${w.slice(0, k).join(' ').replace(/,$/, '')}<span class="q">${w.slice(k).join(' ')}</span>` : s;
};
{
  // LRR lines: output-space normalization (keyed as 'LRR, velocity scale' in results.js) is the solid lead where present,
  // falling back to per-dimension. Retired variants are filtered out so a data refresh cannot reintroduce them.
  const OURS_RE = /LRR|W2PO/;
  const LRR3 = ['LRR, velocity scale', 'LRR, per-dimension scale', 'LRR, constant scale'];
  const SHOW = { '*': Object.fromEntries(LRR3.map(n => [n, n])) };
  const keep = (map, ms) => ms.filter(m => !OURS_RE.test(m.name) || map[m.name]).map(m => map[m.name] ? { ...m, name: map[m.name] } : m);
  const ORDER = ['ManiSkill', 'DM Control', 'Isaac Lab', 'Motion tracking', 'MuJoCo', 'Multimodality', 'Diagnostic tasks', 'DPPO benchmark', 'Robomimic + DexMimicGen', 'ReinFlow benchmark', 'D3IL'];
  const TABNAME = {
    'ManiSkill/Standard benchmark': 'ManiSkill',
    'ManiSkill/Speedrun tasks': 'ManiSkill extended',
    'Isaac Lab/FPO++ locomotion': 'Isaac Lab locomotion',
    'Isaac Lab/GenPO tasks': 'Isaac Lab (GenPO)',
    'Isaac Lab/G1 motion tracking': 'G1 motion tracking',
    'DM Control': 'DM Control',
    'MuJoCo': 'MuJoCo',
    'Motion tracking': 'PHC tracking',
    'Diagnostic tasks': 'Diagnostics',
    'DPPO benchmark': 'Gym + Robomimic',
    'Robomimic + DexMimicGen': 'Robomimic + DexMimicGen',
    'ReinFlow benchmark': 'Kitchen + Robomimic + Gym',
    'D3IL': 'D3IL'
  };
  const FT = new Set(['DPPO benchmark', 'Robomimic + DexMimicGen', 'ReinFlow benchmark', 'D3IL']);
  RESULTS.benchmarks.sort((a, b) => (ORDER.indexOf(a.name) + 1 || 99) - (ORDER.indexOf(b.name) + 1 || 99));

  const TABS = [];
  for (const b of RESULTS.benchmarks) {
    const map = SHOW[b.name] || (b.show && Object.fromEntries(b.show.map(n => [n, n]))) || SHOW['*'];
    const fix = ts => ts.map(t => ({ ...t, methods: keep(map, t.methods) }));
    if (b.name == 'ManiSkill' || b.name == 'Isaac Lab') {
      for (const T of b.tiers) {
        const k = b.name + '/' + T.name;
        TABS.push({ key: k, name: TABNAME[k] || k, xname: b.xname, tasks: fix(T.tasks) });
      }
    } else if (b.tiers) {
      TABS.push({
        key: b.name,
        name: TABNAME[b.name] || b.name,
        xname: b.xname,
        grouped: 1,
        ft: b.finetune,
        caption: b.caption,
        tasks: fix(b.tiers.flatMap(T => T.tasks.map(t => ({
          ...t,
          tier: b.name != 'DM Control' ? T.name : T.name == 'Other' ? 'Other tasks' : T.name + ' tier'
        }))))
      });
    } else {
      TABS.push({ key: b.name, name: TABNAME[b.name] || b.name, xname: b.xname, ft: b.finetune, caption: b.caption, tasks: fix(b.tasks) });
    }
  }
  for (const t of TABS) t.ft = t.ft || FT.has(t.key);

  const CAPS = {
    'ManiSkill/Standard benchmark': 'Ten ManiSkill3 manipulation and control tasks at official PPO settings, scored by deterministic policy success at the end of training.',
    'ManiSkill/Speedrun tasks': 'Ten additional ManiSkill3 tasks including TriFinger and two humanoids, scored by success (and return for the humanoids) at the end of training.',
    'DM Control': 'The 24 DeepMind Control tasks of MuJoCo Playground, grouped by difficulty and scored by final evaluation return.',
    'Isaac Lab/FPO++ locomotion': 'The four legged and humanoid robots from FPO++ in its official trainer, scored by mean training reward over the final iterations.',
    'Isaac Lab/GenPO tasks': 'The eight Isaac Lab tasks from GenPO, from Ant to a dexterous hand, scored by mean training reward over the final iterations.',
    'Isaac Lab/G1 motion tracking': 'A G1 humanoid imitating recorded human motions from FPO++, scored by mean training reward over the final iterations.',
    'MuJoCo': 'Seven Gymnasium MuJoCo tasks in a shared training loop, scored by final evaluation return.',
    'Motion tracking': 'Physics-based humanoid motion tracking on AMASS clips (PHC), scored by the fraction of clips tracked to completion. Dashed lines mark published finals.',
    'DPPO benchmark': 'Gym locomotion (D4RL), state Robomimic and pixel Robomimic in DPPO\'s fine-tuning setups using its released diffusion checkpoints, scored by episode return on Gym and success rate on Robomimic.',
    'Robomimic + DexMimicGen': 'Image-based Robomimic and DexMimicGen manipulation in FPO++\'s fine-tuning setup, scored by deterministic success rate.',
    'ReinFlow benchmark': 'Franka Kitchen, pixel Robomimic, and Gym locomotion in ReinFlow\'s fine-tuning setup, scored by success rate (episode return on Gym).',
    'Multimodality': '2D navigation tasks with multiple equally good goals, scored by normalized visitation entropy across goals (1 when all goals are visited equally often).',
    'Diagnostic tasks': 'Five small tasks in the shared training loop, each isolating one RL failure mode and scored by final evaluation return.'
  };

  const DASH = '6 3.5';
  const STYLE = {
    'LRR, velocity scale': { c: 'var(--accent)', label: 'LRR (output-space)', short: 'LRR (output)' },
    'LRR, per-dimension scale': { c: 'var(--accent)', dash: DASH, label: 'LRR (per-dim)', short: 'LRR (per-dim)' },
    'LRR, constant scale': { c: 'var(--accent)', dash: '2 2.5', label: 'LRR (const)', short: 'LRR (const)' },
    'Gaussian PPO': { c: 'var(--gauss)', short: 'Gaussian PPO' },
    'Gaussian PPO (lr 1e-3, clip 0.2)': { c: 'var(--gauss)', label: 'Gaussian PPO', short: 'Gaussian PPO' },
    'ReinFlow': { c: 'var(--reinflow)' },
    'FPO': { c: 'var(--fpo)' },
    'FPO (original settings)': { c: 'var(--fpo)', label: 'FPO', short: 'FPO' },
    'FPO, adapted (lr 1e-4, clip 0.1)': { c: 'var(--fpo)', dash: DASH, label: 'FPO (adapted)', short: 'FPO adapted' },
    "FPO with FPO++'s ratio stabilizers": { c: 'var(--fpopp)', label: 'FPO + FPO++ ratio', short: 'FPO + FPO++ ratio' },
    'FPO, lr 3e-4, clip 0.01': { c: 'var(--fpo)', dash: DASH, label: 'FPO (clip 0.01)', short: 'FPO clip 0.01' },
    'FPO++ (released settings)': { c: 'var(--fpopp)', label: 'FPO++', short: 'FPO++' },
    'FPO++, lr 1e-4, clip 0.3': { c: 'var(--fpopp)', dash: DASH, label: 'FPO++ (lr 1e-4)', short: 'FPO++ lr 1e-4' },
    'FPO++, PickCube retune (lr 3e-4, clip 0.2)': { c: 'var(--fpopp)', label: 'FPO++ (retuned)', short: 'FPO++ retune' },
    "FPO loss in FPO++'s trainer": { c: 'var(--fpo)', dash: DASH, label: 'FPO loss', short: 'FPO loss' },
    "FPO loss in FPO++'s trainer, lr 3e-5, clip 0.02": { c: 'var(--fpo)', label: 'FPO loss (lr 3e-5)', short: 'FPO loss, lr 3e-5' },
    "FPO++ loss in ReinFlow's fine-tuning setup": { c: 'var(--fpopp)', label: 'FPO++ loss', short: 'FPO++ loss' },
    "FPO++ loss in DPPO's fine-tuning setup": { c: 'var(--fpopp)', label: 'FPO++ loss', short: 'FPO++ loss' },
    "FPO loss in ReinFlow's fine-tuning setup": { c: 'var(--fpo)', label: 'FPO loss', short: 'FPO loss' },
    'FPO++ (official code)': { c: 'var(--fpopp)', label: 'FPO++', short: 'FPO++' },
    'DPPO': { c: 'var(--dppo)' },
    'GMM PPO': { c: 'var(--gauss)', dash: DASH },
    'FPO, running normalizer': { c: 'var(--fpo)', label: 'FPO (running norm)', short: 'FPO, running norm' },
    'FPO++, running normalizer': { c: 'var(--fpopp)', label: 'FPO++ (running norm)', short: 'FPO++, running norm' }
  };
  const sty = n => STYLE[n] || (
    /^FPO\+\+ loss, shared/.test(n)
      ? { c: 'var(--fpopp)', label: 'FPO++ loss' + (/original/.test(n) ? ' (orig)' : ''), short: 'FPO++ loss' + (/original/.test(n) ? ', orig' : ''), ...(/original/.test(n) ? { dash: DASH } : {}) }
      : /^FPO loss, shared/.test(n)
        ? { c: 'var(--fpo)', label: 'FPO loss' + (/original/.test(n) ? ' (orig)' : ''), short: 'FPO loss' + (/original/.test(n) ? ', orig' : ''), ...(/original/.test(n) ? { dash: DASH } : {}) }
        : {}
  );

  // Lead LRR line solid and heavier on top; baselines and other variants thinner beneath.
  function looks(live) {
    const cur = LRR3.find(n => live.includes(n)) || live.find(n => /^LRR/.test(n));
    const nLrr = live.filter(n => /^LRR/.test(n)).length;
    const L = {};
    for (const n of live) {
      const s = sty(n);
      const disp = (n === cur && nLrr === 1) ? 'LRR' : (s.label || n);
      const short = (n === cur && nLrr === 1) ? 'LRR' : (s.short || disp);
      L[n] = n == cur
        ? { ...s, label: disp, short, c: 'var(--accent)', dash: undefined, w: 2.2, z: 2, cur: 1 }
        : { ...s, label: disp, short, w: s.dash ? 1.2 : 1.4, o: s.dash ? 0.7 : 0.85, z: 0 };
    }
    return { cur, L, order: live.filter(n => n == cur).concat(live.filter(n => n != cur)) };
  }

  // One line per method: the lead LRR and, per baseline family (same colour), its setting with the best mean rank over
  // the tab's tasks; other LRR scales and baseline settings are dropped. Legend toggles drive both the curves and the table.
  const offs = {};
  function dropped(B, order, L) {
    const lead = order.find(n => L[n].cur), fam = {};
    for (const n of order) if (n != lead) (fam[n == 'GMM PPO' ? 'gmm' : L[n].c] ||= []).push(n);
    const score = (n, t) => {
      const m = t.methods.find(x => x.name == n), f = m ? m.runs.map(r => r[r.length - 1]).filter(Boolean) : [];
      if (!f.length || (m.div && m.div.every(Boolean) && !m.final)) return -1e9;
      const v = m.final || f.map(p => p[1]);
      return v.reduce((a, x) => a + x, 0) / v.length;
    };
    const off = new Set(order.filter(n => n != lead && /^LRR/.test(n)));
    for (const [c, ns] of Object.entries(fam)) {
      if (ns.length < 2 || /^LRR/.test(ns[0])) continue;
      const rank = n => B.tasks.reduce((a, t) => a + ns.filter(o => score(o, t) > score(n, t)).length, 0);
      const best = ns.reduce((a, n) => rank(n) < rank(a) ? n : a);
      ns.forEach(n => n != best && off.add(n));
    }
    return off;
  }

  // Compute mean and standard error across seeds at each evaluation step.
  const stats = (runs, ragged) => {
    runs = runs.filter(r => r.length);
    if (!runs.length) return { mu: [], se: [] };
    const n = (ragged ? Math.max : Math.min)(...runs.map(r => r.length));
    const mu = [], se = [];
    for (let i = 0; i < n; i++) {
      const at = runs.filter(r => r.length > i);
      const x = at[0][i][0];
      const vals = at.map(r => r[i][1]);
      const m = vals.reduce((a, b) => a + b, 0) / vals.length;
      const v = vals.length > 1 ? vals.reduce((a, b) => a + (b - m) ** 2, 0) / (vals.length - 1) : 0;
      mu.push([x, m]);
      se.push([x, Math.sqrt(v / vals.length)]);
    }
    return { mu, se };
  };

  const fmtStep = v => v >= 1e6 ? (v / 1e6).toFixed(v % 1e6 ? 1 : 0) + 'M' : Math.round(v / 1e3) + 'k';
  const fmtNum = (v, k) => k && v ? +(v / 1e3).toFixed(2) + 'k' : +v.toFixed(2) + '';
  function ticks(lo, hi) {
    const steps = [1, 2, 2.5, 5, 10];
    let p = 10 ** Math.floor(Math.log10((hi - lo) / 8)), k = 0;
    const at = () => {
      const s = steps[k] * p, a = Math.ceil(lo / s - 1e-9) * s;
      return Array.from({ length: Math.floor((hi - a) / s + 1e-9) + 1 }, (_, i) => +(a + i * s).toPrecision(12));
    };
    let t = at();
    while (t.length > 4) { if (++k == steps.length) { k = 0; p *= 10; } t = at(); }
    return t;
  }

  const ctx = document.createElement('canvas').getContext('2d');
  const FONT = getComputedStyle(document.body).fontFamily;
  const textW = (s, fs) => { ctx.font = fs + 'px ' + FONT; return ctx.measureText(s).width; };
  let clipN = 0;

  function plot(el, title, series, xmax, pct = true, xfmt = fmtStep, xname = 'environment steps', show = { xt: 1, xn: 1, yn: 1 }, yname = pct ? 'success (%)' : 'return', refs = []) {
    const W = el.clientWidth, H = el.clientHeight, fs = 11;
    const mus = series.map(s => ({ ...s, ...stats(s.runs, s.ragged) })), live = mus.filter(s => s.mu.length);
    let y0 = 0, y1 = 1, yt = [0, 0.5, 1];
    if (!pct && live.length) {
      const ys = live.flatMap(s => s.mu.map(q => q[1]));
      const lo = Math.min(...ys), hi = Math.max(...ys), pad = 0.08 * (hi - lo || Math.abs(hi) || 1);
      [y0, y1] = [lo - pad, hi + pad];
      yt = ticks(y0, y1);
    }
    const r01 = pct === 'ratio', k = yt.every(v => !v || Math.abs(v) >= 1e3);
    const lab = v => r01 ? +v.toFixed(2) + '' : pct ? Math.round(v * 100) + '' : fmtNum(v, k);
    const fv = v => r01 ? v.toFixed(2) : pct ? Math.round(v * 100) + '%' : Math.abs(v) < 10 ? v.toFixed(2) : Math.round(v) + '';
    const m = { l: (show.yn ? fs + 14 : 10) + Math.max(...yt.map(v => textW(lab(v), fs))), r: 10, t: 24, b: (show.xt ? fs + 8 : 6) + (show.xn ? fs + 6 : 0) };
    const X = v => m.l + v / xmax * (W - m.l - m.r);
    const Y = v => H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b);
    const clampY = v => Math.max(pct ? 0 : y0, Math.min(pct ? 1 : y1, v));
    const id = 'clip' + (++clipN);

    let g = `<defs><clipPath id="${id}"><rect x="${m.l}" y="${m.t - 3}" width="${Math.max(0, W - m.l - m.r + 3)}" height="${H - m.t - m.b + 6}"/></clipPath></defs>`;
    g += `<text class="ttl" x="${textW(title, 12) * 1.05 < W - m.l - 6 ? m.l : 4}" y="14">${title}</text>`;
    g += yt.map(v => `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="tick" x="${m.l - 6}" y="${(Y(v) + fs * 0.35).toFixed(1)}" text-anchor="end">${lab(v)}</text>`).join('');
    const xs = (W - m.l - m.r) / 2 > textW(xfmt(xmax / 2), fs) / 2 + textW(xfmt(xmax), fs) + 10 ? [0, 0.5, 1] : [0, 1];
    if (show.xt) g += xs.map(f => `<text class="tick" x="${X(f * xmax).toFixed(1)}" y="${H - m.b + fs + 3}" text-anchor="${['start', 'middle', 'end'][f * 2]}">${f ? xfmt(f * xmax) : 0}</text>`).join('');
    if (show.xn) g += `<text class="ax" x="${(m.l + W - m.r) / 2}" y="${H - 5}" text-anchor="middle">${xname}</text>`;
    if (show.yn) g += `<text class="ax" transform="translate(${fs + 2} ${(m.t + H - m.b) / 2}) rotate(-90)" text-anchor="middle">${yname}</text>`;
    g += `<line class="axis" x1="${m.l}" y1="${H - m.b}" x2="${W - m.r}" y2="${H - m.b}"/><g clip-path="url(#${id})">`;

    const path = p => p.map((q, i) => (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');
    // ±1 standard-error band around the lead LRR curve.
    mus.forEach(s => {
      if (s.cur && s.runs.length > 1 && s.mu.length > 1) {
        const up = s.mu.map((q, i) => [q[0], clampY(q[1] + s.se[i][1])]);
        const dn = s.mu.map((q, i) => [q[0], clampY(q[1] - s.se[i][1])]).reverse();
        g += `<path class="band" d="${path(up)}L${dn.map(q => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L')}Z" fill="${s.c}"/>`;
      }
    });
    mus.forEach(s => (s.div || []).forEach((d, j) => {
      const r = s.runs[j];
      if (!d || !r || !r.length) return;
      const x = X(r[r.length - 1][0]), y = Y(r[r.length - 1][1]);
      g += `<path class="dv" d="M${(x - 3.5).toFixed(1)} ${(y - 3.5).toFixed(1)}L${(x + 3.5).toFixed(1)} ${(y + 3.5).toFixed(1)}M${(x - 3.5).toFixed(1)} ${(y + 3.5).toFixed(1)}L${(x + 3.5).toFixed(1)} ${(y - 3.5).toFixed(1)}" stroke="${s.c}"/>`;
    }));
    [...live].sort((a, b) => a.z - b.z).forEach(s => {
      g += `<path class="mu" d="${path(s.mu)}" stroke="${s.c}" stroke-width="${s.w}" opacity="${s.o || 1}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>`;
      if (s.cur && s.mu.length && !(s.div || []).every(Boolean)) {
        const last = s.mu[s.mu.length - 1];
        g += `<circle cx="${X(last[0]).toFixed(1)}" cy="${Y(last[1]).toFixed(1)}" r="2.6" fill="${s.c}"/>`;
      }
    });
    refs.forEach(r => {
      const c = /^FPO/.test(r.name) ? 'var(--fpo)' : 'var(--gauss)', y = Y(r.value);
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${c}" stroke-width="1.2" stroke-dasharray="5 3"/><text class="tick" x="${W - m.r - 2}" y="${(y - 4).toFixed(1)}" text-anchor="end" style="fill:${c}">${r.name.replace(' (published)', '')} ${pct ? (r.value * 100).toFixed(1) + '%' : fv(r.value)}</text>`;
    });
    g += `</g><line class="xh" y1="${m.t}" y2="${H - m.b}" visibility="hidden"/><rect x="${m.l}" y="0" width="${Math.max(0, W - m.l - m.r)}" height="${H}" fill="transparent"/>`;
    el.querySelector('svg').innerHTML = g;

    const tip = el.querySelector('.tip'), xh = el.querySelector('.xh');
    el.onpointermove = e => {
      if (!live.length) return;
      const r = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(xmax, (e.clientX - r.left - m.l) / (W - m.l - m.r) * xmax));
      const rows = live.map(s => {
        let q = s.mu[0];
        for (const p of s.mu) if (Math.abs(p[0] - x) < Math.abs(q[0] - x)) q = p;
        return { s, q };
      });
      const sx = rows[0].q[0];
      xh.setAttribute('x1', X(sx)); xh.setAttribute('x2', X(sx)); xh.setAttribute('visibility', 'visible');
      tip.innerHTML = `<div style="font-weight:600;margin-bottom:2px">${xfmt(sx)}</div>` + rows.map(({ s, q }) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${swatch(s)}${s.label}</span><b>${fv(q[1])}</b></div>`).join('');
      tip.style.display = 'block';
      const left = X(sx) + 10 + tip.offsetWidth > W - 4 ? Math.max(4, X(sx) - 10 - tip.offsetWidth) : X(sx) + 10;
      tip.style.left = left + 'px';
      tip.style.top = '22px';
    };
    el.onpointerleave = () => { tip.style.display = 'none'; xh.setAttribute('visibility', 'hidden'); };
  }

  const panel = id => `<div class="curve-panel" id="${id}"><svg></svg><div class="tip"></div></div>`;
  const swatch = s => `<svg class="sw" width="18" height="8" aria-hidden="true"><line x1="1" y1="4" x2="17" y2="4" stroke="${s.c}" stroke-width="${s.w || 2}" opacity="${s.o || 1}"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/></svg>`;
  let cur = 0;
  try { cur = Math.min(+localStorage.getItem('tab1206') || 0, TABS.length - 1); } catch (e) {}

  function draw() {
    const B = TABS[cur];
    const btn = (b, i) => `<button role="tab" aria-selected="${b === B}" data-i="${i}">${b.name}</button>`;
    document.getElementById('tabs').innerHTML = `<span>From scratch</span><div>` + TABS.map((b, i) => b.ft ? '' : btn(b, i)).join('') + `</div><span>Fine-tuning</span><div>` + TABS.map((b, i) => b.ft ? btn(b, i) : '').join('') + '</div>';
    const live = B.tasks.length ? B.tasks[0].methods.map(m => m.name).filter(n => B.tasks.some(t => (t.methods.find(m => m.name == n) || { runs: [] }).runs.some(r => r.length))) : [];
    const first = looks(live), drop = dropped(B, first.order, first.L);
    const { cur: lead, L, order } = looks(live.filter(n => !drop.has(n)));
    const off = offs[B.key] ||= new Set();
    const named = t => order.filter(n => !off.has(n)).map(n => {
      const m = t.methods.find(x => x.name == n) || { runs: [] };
      return { name: n, runs: m.runs, div: m.div, ragged: t.ragged, ...L[n] };
    });
    document.getElementById('legend').innerHTML = order.map(n => `<button type="button" data-n="${n}" aria-pressed="${!off.has(n)}"${n == lead ? ' class="ours"' : ''}>${swatch(L[n])}${L[n].label}</button>`).join('') + (B.tasks.some(t => t.methods.some(m => (m.div || []).some(Boolean))) ? '<b><svg class="sw" width="20" height="8" aria-hidden="true"><path class="dv" d="M6 1L14 7M6 7L14 1" stroke="currentColor"/></svg>diverged</b>' : '');

    const mult = document.getElementById('mult'), n = B.tasks.length;
    const cols = innerWidth < 600 ? 2 : n % 4 == 0 || n > 7 ? 4 : 3;
    const sameX = B.tasks.every(t => t.budget == B.tasks[0].budget);
    mult.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
    mult.innerHTML = B.tasks.map((t, i) => panel('p' + i)).join('');
    B.tasks.forEach((t, i) => {
      const bottom = i + cols >= n;
      const show = { xt: bottom || !sameX, xn: bottom, yn: i % cols == 0 || t.metric != B.tasks[i - 1].metric };
      plot(
        document.getElementById('p' + i),
        t.name,
        named(t),
        t.budget,
        t.metric == 'ratio' ? 'ratio' : t.metric != 'return',
        B.xname == 'iteration' || B.xname == 'updates' ? v => Math.round(v) : fmtStep,
        B.xname || 'environment steps',
        show,
        t.yname,
        t.refs || []
      );
    });
    document.getElementById('cap').textContent = CAPS[B.key] || B.caption || '';

    const fin = r => r.length ? r[r.length - 1] : null;
    const stat = (m, t) => {
      if (!m) return null;
      const f = m.runs.map(fin).filter(Boolean);
      if (!f.length) return null;
      if (m.div && m.div.every(Boolean) && !m.final) return { dead: 1, mean: -1e9 };
      const v = m.final || f.map(p => t.metric == 'success' ? p[1] * 100 : p[1]);
      return {
        some: (m.div || []).some(Boolean),  // some seeds diverged (they keep their last score): marked †
        mean: v.reduce((a, x) => a + x, 0) / v.length,
        part: m.runs.some((r, j) => r.length && !(m.div || [])[j] && r[r.length - 1][0] < 0.85 * t.budget) || (m.stopped || []).some(Boolean) || (m.running || []).some(Boolean)
      };
    };
    const num = (x, t) => Math.abs(x.mean) >= 1e6 ? x.mean.toExponential(0).replace('e+', 'e') : t.digits ? x.mean.toFixed(t.digits) : Math.round(x.mean);
    document.getElementById('finaltitle').textContent = B.name + ', final score.';
    const shown = order.filter(n => !off.has(n));
    document.getElementById('final').innerHTML = !shown.length ? '' :
      '<thead><tr><th>Task</th>' + shown.map(n => `<th${n == lead ? ' class="ours"' : ''}>${hd(L[n].short || n)}</th>`).join('') + '</tr></thead><tbody>' +
      B.tasks.map((t, i) => {
        const st = shown.map(n => stat(t.methods.find(x => x.name == n), t));
        const best = Math.max(...st.map(x => x ? x.mean : -1e9));
        const head = B.grouped && (!i || t.tier != B.tasks[i - 1].tier) ? `<tr class="grp"><td colspan="${shown.length + 1}">${t.tier}</td></tr>` : '';
        return head + `<tr><td>${t.name}</td>` + st.map((x, j) =>
          x && x.dead ? '<td class="muted">&times;</td>'
          : x ? `<td${shown[j] == lead ? ' class="ours"' : ''}>${x.mean == best && shown.length > 1 ? `<b>${num(x, t)}</b>` : num(x, t)}${x.part ? '*' : ''}${x.some ? '&dagger;' : ''}</td>`
          : '<td class="muted">&ndash;</td>'
        ).join('') + '</tr>';
      }).join('') + '</tbody>';
  }

  document.getElementById('legend').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const off = offs[TABS[cur].key];
    if (off.has(b.dataset.n)) off.delete(b.dataset.n); else off.add(b.dataset.n);
    draw();
  });
  document.getElementById('tabs').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    cur = +b.dataset.i;
    try { localStorage.setItem('tab1206', cur); } catch (e) {}
    draw();
    const bar = e.currentTarget, fig = document.getElementById('legend');
    if (fig.getBoundingClientRect().top < bar.offsetHeight) {
      fig.style.scrollMarginTop = bar.offsetHeight + 12 + 'px';
      fig.scrollIntoView({ block: 'start' });
    }
  });

  // Breadth line in the abstract, generated directly from RESULTS.versus.
  {
    const V = RESULTS.versus || [];
    const chk = V.filter(g => g.lrrdiv[0] !== null), scr = chk.filter(g => g.setting == 'scratch');
    const tot = (rows, f) => rows.reduce((a, g) => { const c = f(g); return c && c[0] !== null ? [a[0] + c[0], a[1] + c[1]] : a; }, [0, 0]);
    const lrr = tot(scr, g => g.lrrdiv);
    const ntask = V.reduce((a, g) => a + g.n, 0);
    const base = {};
    for (const g of scr) for (const [k, v] of Object.entries(g.vs)) if (v.div && v.div[0] !== null) { base[k] ||= [0, 0]; base[k][0] += v.div[0]; base[k][1] += v.div[1]; }
    const gd = document.getElementById('glance-div');
    if (gd) {
      gd.textContent = `${lrr[0]} of ${lrr[1]}`;
      document.getElementById('glance-div-txt').textContent = 'checked from-scratch LRR runs diverged, with one setting per suite.';
      document.getElementById('glance-div-base').textContent = 'Under the same protocol, ' + ['FPO', 'FPO++', 'Gaussian PPO'].filter(k => base[k]).map(k => `${k} ${base[k][0]} of ${base[k][1]}`).join(', ') + '.';
    }
    document.getElementById('breadth').innerHTML = `We test LRR across ${ntask} tasks in locomotion, manipulation, and legged control, both from scratch and when fine-tuning pretrained policies. None of its ${lrr[1]} checked from-scratch runs diverged.`;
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

  // Learning from pixels: one panel per image trainer, the lead LRR against that trainer's own method and the losses
  // moved into it, read from the same tabs as the full results.
  const pixBox = document.getElementById('pixmult');
  const PIX = [['ReinFlow benchmark', 'Robomimic', 'Can', 'Can, ReinFlow\'s trainer'],
               ['ReinFlow benchmark', 'Robomimic', 'Square', 'Square, ReinFlow\'s trainer'],
               ['Robomimic + DexMimicGen', null, 'Threading', 'Threading, FPO++\'s trainer'],
               ['DPPO benchmark', 'Robomimic (pixels)', 'Can', 'Can, DPPO\'s trainer']];
  const pixTasks = PIX.map(([k, tier, nm, title]) => {
    const B = TABS.find(b => b.key == k), t = B && B.tasks.find(x => x.name == nm && (!tier || x.tier == tier));
    return t && { B, t, title };
  }).filter(Boolean);
  function drawPix() {
    if (!pixBox || !pixTasks.length) return;
    const cols = innerWidth < 600 ? 2 : pixTasks.length;
    pixBox.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`;
    pixBox.innerHTML = pixTasks.map((_, i) => panel('px' + i)).join('');
    const seen = new Map();
    pixTasks.forEach(({ B, t, title }, i) => {
      const live = t.methods.filter(m => (!/^LRR/.test(m.name) || m.name == LRR3[0]) && !/^FPO loss/.test(m.name) && m.runs.some(r => r.length)).map(m => m.name);
      const { L, order } = looks(live);
      if (L['FPO++ (official code)']) L['FPO++ (official code)'] = { ...L['FPO++ (official code)'], dash: DASH, label: 'FPO++ (its own trainer)' };
      for (const n of order) if (!seen.has(L[n].label)) seen.set(L[n].label, L[n]);
      const series = order.map(n => { const m = t.methods.find(x => x.name == n); return { name: n, runs: m.runs, div: m.div, ragged: t.ragged, ...L[n] }; });
      plot(document.getElementById('px' + i), title, series, t.budget, true,
        B.xname == 'iteration' || B.xname == 'updates' ? v => Math.round(v) : fmtStep, B.xname || 'environment steps',
        { xt: 1, xn: 1, yn: i % cols == 0 });
    });
    const lead = [...seen.entries()].sort((a, b) => (b[1].cur || 0) - (a[1].cur || 0));
    document.getElementById('pixlegend').innerHTML = lead.map(([lab, s]) => `<button type="button" tabindex="-1" aria-pressed="true"${s.cur ? ' class="ours"' : ''}>${swatch(s)}${lab}</button>`).join('');
  }

  draw();
  drawPix();
  new ResizeObserver(() => draw()).observe(document.getElementById('mult'));
  if (pixBox) new ResizeObserver(() => drawPix()).observe(pixBox);
}
