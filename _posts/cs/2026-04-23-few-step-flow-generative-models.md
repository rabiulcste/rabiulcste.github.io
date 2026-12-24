---
title: "One-step generative models"
description: "How one-step generative models work: flow matching, consistency models, shortcut models and MeanFlow, where their math comes from, and why they are hard to train."
author: "Rabiul Awal"
layout: post
date: 2026-04-23
mathjax: true
catalog: true
catalog_main_sections_only: true
category:
    - 'cs'
tag: [flow-matching, diffusion, one-step-generation]
---

<style>
:root {
  --fig-paper:    var(--bg-page);   /* figures draw on the page, in the site's neutral paper greys */
  --fig-panel:    var(--well);
  --fig-frame:    var(--border-muted);
  --fig-ink:      #3a3a38;
  --fig-ink-soft: #656563;
  --fig-ink-mute: #686866;   /* 4.9:1 on the figure panels */
  --fig-blue:     #6b8caf;
  --fig-sage:     #8fa68a;
  --fig-amber:    #c89060;
  --fig-rose:     #c66c5e;
  --fig-plum:     #997aa8;
  --fig-ochre:    #c9a35c;
  /* Darker inks of the series colours for labels: the series colours stay soft for lines and fills,
     text gets at least 4.7:1 on the figure panels. */
  --fig-blue-ink:  #4c6b8c;
  --fig-sage-ink:  #596e54;
  --fig-amber-ink: #905d32;
}
@media (prefers-color-scheme: dark) {
  :root {
    --fig-paper:    #1c1c20;
    --fig-panel:    #25252b;
    --fig-frame:    #3a3a40;
    --fig-ink:      #d8d4cc;
    --fig-ink-soft: #989288;
    --fig-ink-mute: #8a847a;
    --fig-blue:     #87a4c2;
    --fig-sage:     #a6bba0;
    --fig-amber:    #d8a578;
    --fig-rose:     #d68478;
    --fig-plum:     #ad95bb;
    --fig-ochre:    #d4b574;
    --fig-blue-ink:  var(--fig-blue);
    --fig-sage-ink:  var(--fig-sage);
    --fig-amber-ink: var(--fig-amber);
  }
}
.fig-card {
  margin: 1.6rem 0 1.4rem;
  position: relative;
}
.fig-card-title {
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
  text-align: center;
  letter-spacing: -0.008em;
  margin: 0 0 10px;
}
.fig-card-inner:has(button, input) {   /* a demo with controls sits in a well; plain figures sit on the page */
  background: var(--fig-panel);
  border: 1px solid color-mix(in srgb, var(--border-muted) 55%, transparent);
  border-radius: var(--well-radius);
  padding: 14px 16px;
}
.fig-card-inner .tabs {
  background: color-mix(in srgb, var(--text) 6%, transparent);
  margin: 0;
}
.fig-card-inner input[type="range"] {
  accent-color: var(--fig-blue-ink);
  cursor: pointer;
}
.fig-ctrl-row {
  display: flex;
  align-items: center;
  gap: 8px 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.fig-ctrl-slider {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1 1 180px;
  min-width: 0;
}
.fig-ctrl-slider input[type="range"] {
  flex: 1;
  min-width: 72px;
}
.fig-ctrl-label {
  font-size: 12.5px;
  color: var(--fig-ink-mute);
  white-space: nowrap;
}
.fig-ctrl-val {
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--fig-ink-soft);
  white-space: nowrap;
  min-width: 38px;
  text-align: right;
}
.fig-demo-note {
  font-size: 13px;
  line-height: 1.5;
  color: var(--fig-ink-soft);
  margin: 10px 0 0;
}
.fig-card svg, .fig-card canvas {
  display: block;
  width: 100%;
  height: auto;
}
.cskip-svg {
  max-width: 560px;
  margin-inline: auto;
}
.cskip-svg .ck-tick { font-size: 12px; fill: var(--fig-ink-mute); }
.cskip-svg .ck-axis-lbl { font-size: 12px; fill: var(--fig-ink-soft); }
.cskip-svg .ck-series { font-size: 13px; font-weight: 500; }
@media (max-width: 640px) {
  .fig-card-inner:has(button, input) { padding: 12px; }
  .cskip-svg .ck-tick { font-size: 14.5px; }
  .cskip-svg .ck-axis-lbl { font-size: 14px; }
  .cskip-svg .ck-series { font-size: 15px; }
}
.fig-card figcaption,
figure.fig-card > figcaption {
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.55;
  letter-spacing: -0.004em;
  margin: 10px 0 0;
  font-style: normal;
}
.fig-paper {
  margin: 1.6rem 0 1.4rem;
}
.fig-paper-title {
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
  text-align: center;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  margin: 0 0 8px;
}
.fig-paper img { display: block; width: 100%; height: auto; border-radius: 4px; }
@media (prefers-color-scheme: light) { .fig-paper img { mix-blend-mode: multiply; } }   /* white sheets blend into the page */
.fig-paper > figcaption,
figure.fig-paper > figcaption {
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.55;
  letter-spacing: -0.004em;
  margin: 10px 0 0;
  font-style: normal;
}
.eq {
  margin: 1.2rem 0 0.3rem;
  overflow-x: auto;
  text-align: center;
}
.eq .MathJax_Display { margin: 0 !important; }
.eq-label {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 1.4rem;
  font-style: normal;
  line-height: 1.5;
}
.callout {
  background: var(--well);
  border-left: 2.5px solid var(--border-muted);
  padding: 12px 18px;
  margin: 1.4rem 0;
  border-radius: 0 6px 6px 0;
  font-size: 15px;
  color: var(--text-muted);
  line-height: 1.65;
}
.trajectory-sketch {   /* a well, like code blocks */
  background: var(--well);
  padding: var(--well-pad);
  border-radius: var(--well-radius);
  margin: 1rem 0 0.4rem;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.55;
  color: var(--text);
}
.trajectory-sketch pre {   /* the sketch is the well; its pre is plain */
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  white-space: pre;
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  color: inherit;
}
@media (prefers-color-scheme: dark) {
  .eq .MathJax, .eq .MathJax_Display, .eq .MathJax svg { color: var(--text) !important; fill: var(--text) !important; }
  .eq-label { color: var(--text-muted); }
  .fig-card-inner:has(button, input) { border-color: rgba(255, 255, 255, 0.08); }
  .fig-card-inner .tabs { background: rgba(255, 255, 255, 0.05); }
}
.ref-list { font-size: 0.875rem; color: var(--text-muted); padding-left: 1.4rem; }
.ref-list li { margin-bottom: 0.4rem; line-height: 1.55; }
sup.cite { line-height: 0; vertical-align: baseline; position: relative; top: -0.32em; font-size: 0.72em; }
sup[role="doc-noteref"] { line-height: 0; }
sup.cite a { color: var(--fig-blue-ink); text-decoration: none; font-size: inherit; vertical-align: baseline; margin-left: 1px; }
sup.cite a:hover { text-decoration: underline; }
/* Footnotes: visually distinct from citations — smaller, muted, italic numeral */
sup[role="doc-noteref"] a.footnote {
  color: var(--fig-ink-mute);
  text-decoration: none;
  font-size: 10px;
  font-style: italic;
  vertical-align: super;
  padding: 0 0.05em;
}
sup[role="doc-noteref"] a.footnote::before { content: "†"; margin-right: 0.1em; }
sup[role="doc-noteref"] a.footnote:hover { color: var(--fig-ink); text-decoration: underline; }
.footnotes { font-size: 0.875rem; color: var(--text-muted); border-top: 1px solid var(--border-muted); margin-top: 2.4rem; padding-top: 0.9rem; }
.footnotes ol { padding-left: 1.2rem; }
.footnotes li { margin-bottom: 0.45rem; line-height: 1.55; }
.footnotes a.reversefootnote { color: var(--text-muted); text-decoration: none; margin-left: 0.3em; }
.footnotes a.reversefootnote:hover { color: var(--text); }
.post-table-wrap { overflow-x: auto; margin: 1.4rem 0 1.6rem; }
.post-table {
  border-collapse: collapse;
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  width: 100%;
  min-width: 0;
  line-height: 1.48;
  border-top: 1.5px solid var(--text);
  border-bottom: 1.5px solid var(--text);
}
.post-table th {
  text-align: left;
  padding: 8px 12px;
  font-weight: 600;
  color: var(--text-muted);
  border-bottom: 1px solid var(--border-muted);
  font-size: 12px;
  letter-spacing: 0.01em;
}
.post-table th:first-child:not(.center), .post-table td:first-child:not(.center) { padding-left: 0; }
.post-table th:last-child:not(.center), .post-table td:last-child:not(.center) { padding-right: 0; }
.post-table th.center, .post-table td.center { text-align: center; }
.post-table td {
  padding: 10px 12px;
  border-bottom: 1px solid var(--border-hairline);
  color: var(--text);
  vertical-align: top;
}
.post-table td.muted, .post-table .muted { color: var(--text-muted); }
.post-table td.good { color: var(--text); font-weight: 600; }
.post-table td.label { color: var(--text); font-weight: 600; }
.post-table tbody tr:last-child td,
.post-table tbody td[rowspan] { border-bottom: 0; }
.post-table-note {
  font-size: 0.875rem;
  color: var(--text-muted);
  line-height: 1.55;
  letter-spacing: -0.004em;
  margin: 10px 0 0;
  font-style: normal;
}
.post-table code {
  background: transparent;
  padding: 0;
  border: 0;
  font-size: 13px;
  color: var(--text);
  font-family: var(--font-mono);
  white-space: nowrap;
}
.post-table--sym td:first-child { white-space: nowrap; padding-right: 16px; }
@media (max-width: 640px) {
  .post-table { font-size: 13px; }
  .post-table--sym th, .post-table--sym td { padding: 8px 0; }
  .post-table--sym td:first-child { padding-right: 14px; }
  /* Prose comparison tables stack into clean labeled cards on phones — zero horizontal clipping. */
  .post-table--stack thead { display: none; }
  .post-table--stack, .post-table--stack tbody, .post-table--stack tr, .post-table--stack td { display: block; width: 100%; }
  .post-table--stack tr { padding: 12px 0; border-bottom: 1px solid var(--border-hairline); }
  .post-table--stack tr:last-child { border-bottom: 0; }
  .post-table--stack td { padding: 3px 0; border-bottom: 0; }
  .post-table--stack td:first-child { font-size: 14px; font-weight: 600; color: var(--text); padding-bottom: 5px; }
  .post-table--stack td[data-label]::before {
    content: attr(data-label) ": ";
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted);
  }
  /* Benchmark table compresses cleanly to fit 5 columns in 390px without clipping. */
  .post-table--bench { font-size: 11.5px; line-height: 1.48; }
  .post-table--bench th { font-size: 11px; padding: 7px 4px; }
  .post-table--bench td { padding: 8px 4px; }
  .post-table--bench th:first-child:not(.center), .post-table--bench td:first-child:not(.center) { padding-left: 0; }
  .post-table--bench th:last-child:not(.center), .post-table--bench td:last-child:not(.center) { padding-right: 0; }
}
</style>

Diffusion and flow models denoise step by step, usually 50 or more steps. Each step is a full forward pass through a billion-parameter network. A single [SDXL](https://arxiv.org/abs/2307.01952) image takes several seconds on an A100 this way, even though the network itself runs in tens of milliseconds. Getting to few-step generation means cutting down the number of denoising steps. The most promising way to do that right now is to learn the jump between noise levels directly, a flow map, instead of learning the local velocity and integrating it. MeanFlow is the cleanest version of this idea I've seen. I wanted to write down how it works, where the math comes from, and why it's so hard to train.

The post leans on a small set of symbols, collected here for reference. Each is also defined where it first appears, so you can skip this and refer back.

<div class="post-table-wrap">
<table class="post-table post-table--sym">
<thead>
<tr><th>Symbol</th><th>Meaning</th></tr>
</thead>
<tbody>
<tr><td>$x_0,\ x_1$</td><td class="muted">a clean data sample and a Gaussian noise sample, the two ends of the trajectory</td></tr>
<tr><td>$t$</td><td class="muted">how noisy the sample is, from $t=0$ (clean data) to $t=1$ (pure noise)</td></tr>
<tr><td>$s,\ r$</td><td class="muted">other time values, the destination of a jump (a cleaner level than $t$)</td></tr>
<tr><td>$z_t$</td><td class="muted">the partly-noised sample at time $t$, somewhere between $x_0$ and $x_1$ (likewise $z_s$, $z_r$ at other times)</td></tr>
<tr><td>$v(z_t, t)$</td><td class="muted">velocity: the direction and speed to move at $z_t$ to follow the trajectory</td></tr>
<tr><td>$\bar{u}(z_t, r, t)$</td><td class="muted">average velocity from $t$ to $r$: the displacement divided by the elapsed time</td></tr>
<tr><td>$\theta$</td><td class="muted">the trained network's weights; $f_\theta$ is a network with weights $\theta$, and $\theta^-$ is a slow-moving copy of them</td></tr>
</tbody>
</table>
</div>

---

## Generation as transport

Generating a sample (say, an image of a dog) means moving probability mass from a noise distribution to the data distribution. This transport can be stochastic (a forward and reverse diffusion SDE) or deterministic (an ODE); every method in this post lives in the deterministic regime, on a path called the probability flow ODE (PF-ODE) <sup class="cite"><a href="#ref-songsde2021">[11]</a></sup>.[^pfode-marginal] Parameterise it by time $t$ running from $t=1$ (pure Gaussian noise) to $t=0$ (clean data). Write $z_t$ for the point on the trajectory at time $t$, and $x_0$ for the clean sample at $t=0$. Because it is deterministic, the path can be run forwards or backwards exactly.

[^pfode-marginal]: Every deterministic sampler in diffusion relies on this result, including [DDIM](https://arxiv.org/abs/2010.02502) and the methods in this post. The PF-ODE shares the same time-marginal distributions $p_t(x)$ as the stochastic diffusion process for every $t$. The PF-ODE drift is $\frac{dx}{dt} = f(x,t) - \tfrac{1}{2}g(t)^2 \nabla_x \log p_t(x)$, with $f$ and $g$ the SDE's drift and diffusion coefficients. Both processes induce the same Fokker–Planck equation for $p_t(x)$, so any solution to one is a solution to the other at the marginal level (Song et al. 2021, Appendix D.1). Trajectories differ, marginals do not.

Standard diffusion and flow models learn to estimate the PF-ODE velocity locally, then numerically solve the learned ODE step by step from noise to data. At each $z_t$ the network gives the speed and direction to move to keep heading toward the dog (or whatever target the trajectory points to). Apply that, take a step, repeat.

Here are a few snapshots of one such flow. Every one-step method in this post tries to skip straight from one of them to another.

<figure class="fig">{% include svg.html src="/img/one-step/flow.svg" phone="/img/one-step/flow-phone.svg" phone_width="380" phone_height="318" alt="Hand-drawn sketch titled &quot;from noise to data&quot;: a noise cloud at t = 1 splits into clusters of dogs, cats and cars by t = 0, and a long arrow asks whether one step could jump the whole way." width="720" height="320" %}</figure>

The core problem with step-by-step integration is that the local velocity at $z_t$ says nothing about where the trajectory ends up globally. The flow has to be followed closely, one small step at a time, or it drifts off course and ends up somewhere wrong. Following it that closely is what makes it expensive.

---

## Flow matching

Flow matching <sup class="cite"><a href="#ref-lipman2022">[1]</a></sup> is the foundation every one-step method builds on or borrows from. It learns a continuous-time flow that moves probability mass from one distribution to another. The source and destination can be any two distributions; unlike diffusion, which fixes the noisy end to Gaussian noise by construction, flow matching has no such constraint. The simplest useful case uses Gaussian noise as the source, which gives straight-line paths between noise and data:[^fm-source]

[^fm-source]: Any source distribution works in the flow-matching framework; Gaussian is convenient because the velocity calculation collapses cleanly, not because it is required. Recent work on [optimal-transport flow matching](https://arxiv.org/abs/2302.00482) exploits this freedom directly.

<div class="eq">$$z_t \;=\; (1 - t)\, x_0 \;+\; t\, x_1$$</div>
<div class="eq-label">$x_0$ is clean data, $x_1 \sim \mathcal{N}(0,I)$, $t \in [0,1]$. At $t=0$ the sample is data; at $t=1$ it is noise.</div>

The velocity along this path is constant: $v = \frac{dz_t}{dt} = x_1 - x_0$. It can be read directly off a training pair $(x_0, x_1)$, with no integration or simulation. A neural network $v_\theta(z_t, t)$ is then trained to predict it at every $(z_t, t)$ by minimising the regression loss $\lVert v_\theta(z_t, t) - (x_1 - x_0) \rVert^2$, which is ordinary supervised learning against a known target.

<span id="why-straight-training-paths-give-a-curved-flow"></span>

Inference is still slow, though. Each individual path $x_0 \leftrightarrow x_1$ is a straight line, but the *marginal* velocity field is not. At any given noisy image $z_t$, many different clean images $x_0$ are plausible, and each candidate has its own straight-line velocity pointing in a slightly different direction. The network has to output the probability-weighted average of all those directions, which traces a curved path through image space. Following a curved path with only local velocity information takes many small steps.

Scrub the demo below to watch this happen: at $t=1$ the field points toward the average of the candidates (none has been chosen), and as $t$ decreases the weights concentrate and particles fan out toward different ones. Try the *candidates* buttons (1, 3, 5): with a single candidate every path is straight and one step is exact, while several candidates force curvature.

<figure class="fig-card">
<div class="fig-card-title">The field averages over every image it could become</div>
<div class="fig-card-inner">
  <div class="fig-ctrl-row">
    <button id="mvPlay" class="btn">&#9654; play</button>
    <div class="fig-ctrl-slider">
      <span class="fig-ctrl-label">t =</span>
      <input type="range" min="0" max="100" value="100" step="1" id="mvScrub">
      <span id="mvTout" class="fig-ctrl-val">1.00</span>
    </div>
    <div style="display:flex;align-items:center;gap:8px;">
      <span class="fig-ctrl-label">candidates</span>
      <div class="tabs" role="group" aria-label="Candidates">
        <button id="mvN1" type="button" class="mv-nbtn" aria-pressed="false">1</button>
        <button id="mvN3" type="button" class="mv-nbtn" aria-pressed="false">3</button>
        <button id="mvN5" type="button" class="mv-nbtn" aria-pressed="false">5</button>
      </div>
    </div>
  </div>
  <canvas id="cvMarginal" style="width:100%;display:block;border-radius:4px;"></canvas>
  <p id="mvCapL" class="fig-demo-note">One candidate: every arrow points straight at it, so a single step from any noise point lands exactly on the data.</p>
</div>
<figcaption>Amber arrows are the marginal velocity field $v(z,t)$ for a one-dimensional toy; time runs across. The bars show each candidate's weight, $w_i \propto \exp(-(z - z_t^{(i)})^2 / 2t^2\sigma^2)$, where $z_t^{(i)}$ is the average position at time $t$ on the way to candidate $i$ and $\sigma$ is the spread of the noise.</figcaption>
</figure>

<script>
(function(){
  var cv  = document.getElementById('cvMarginal');
  var ctx = cv.getContext('2d');
  var LW = 608, LH = 408, MAIN_H = 282, isPhone = false;
  var X0 = 76, X1 = 516, CY = MAIN_H / 2, NSD = 54;
  var TRAJ_STEPS = 400, N_CLOUD = 26, ANIM_DUR = 4200;
  function cssVar(name){ return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function palette(){
    return [cssVar('--fig-blue'), cssVar('--fig-sage'), cssVar('--fig-amber'), cssVar('--fig-plum'), cssVar('--fig-ochre')];
  }
  var scenarios, nActive = 1, tVal = 1.0;
  var animating = false, rafId = null, animStart = null;

  function updateMetrics(){
    var cssW = Math.max(280, Math.round(cv.clientWidth || 608));
    isPhone = cssW < 460;
    LW = cssW;
    MAIN_H = isPhone ? 242 : 284;
    LH = isPhone ? (nActive > 1 ? 378 : 276) : (nActive > 1 ? 412 : 316);
    X0 = isPhone ? 46 : 74;
    X1 = LW - (isPhone ? 58 : 88);
    CY = MAIN_H / 2;
    NSD = isPhone ? 44 : 55;
  }

  function setupCanvas(){
    updateMetrics();
    var dpr  = window.devicePixelRatio || 1;
    cv.width  = Math.round(LW * dpr);
    cv.height = Math.round(LH * dpr);
    cv.style.height = LH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function xAt(t){ return X0 + (1 - t) * (X1 - X0); }

  function weights(y, t, modes){
    var d2 = modes.map(function(m){ var r = (y - (1-t)*m - t*CY) / (Math.max(t, 1e-4) * NSD); return r*r; });
    var lo = Math.min.apply(null, d2), w = d2.map(function(d){ return Math.exp(-(d - lo) / 2); });
    var sum = w.reduce(function(a, b){ return a + b; }, 0);
    return w.map(function(x){ return x / sum; });
  }

  function velocity(y, t, modes){
    var w = weights(y, t, modes), v = 0, i;
    for(i = 0; i < modes.length; i++) v += w[i] * (modes[i] - y);
    return v / Math.max(t, 1e-4);
  }

  function tracePath(y, modes){
    var pts = [{x: X0, y: y}], i, t;
    for(i = 0; i < TRAJ_STEPS; i++){
      t = 1 - i / TRAJ_STEPS;
      y += velocity(y, t, modes) / TRAJ_STEPS;
      pts.push({x: xAt(1 - (i + 1) / TRAJ_STEPS), y: y});
    }
    return pts;
  }

  function arrowHead(x, y, angle, size, col){
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(-size, -size*0.38); ctx.lineTo(-size, size*0.38);
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.restore();
  }

  var FRAC = {1: [0.5], 3: [0.08, 0.36, 0.92], 5: [0.06, 0.24, 0.42, 0.76, 0.94]};
  var Z = {1: [0.9], 3: [-0.97, 0, 0.97], 5: [-1.28, -0.52, 0, 0.52, 1.28]};

  function makeScenario(n){
    var padY = isPhone ? 24 : 22;
    var modes = FRAC[n].map(function(f){ return padY + f * (MAIN_H - 2 * padY); });
    var cloud = [], i, mean = modes.reduce(function(a, b){ return a + b; }, 0) / n;
    for(i = 0; i < N_CLOUD; i++) cloud.push(tracePath(CY + (i / (N_CLOUD - 1) - 0.5) * 4.0 * NSD, modes));
    return {n: n, modes: modes, cloudPaths: cloud,
            exactPaths: Z[n].map(function(z){ return tracePath(CY + z * NSD, modes); }),
            ghost: {x: X1, y: mean}};
  }

  function rebuildScenarios(){
    scenarios = {1: makeScenario(1), 3: makeScenario(3), 5: makeScenario(5)};
  }

  function drawScene(sc, t){
    var dark   = window.matchMedia('(prefers-color-scheme:dark)').matches;
    var PAL    = palette();
    var AMBER  = cssVar('--fig-amber');
    var ROSE   = cssVar('--fig-rose');
    var BG     = cssVar('--fig-panel');
    var INK_S  = cssVar('--fig-ink-soft');
    var INK_M  = cssVar('--fig-ink-mute');
    var FRAME  = cssVar('--fig-frame');
    var n    = sc.n;
    var stepIdx = Math.min(Math.round((1-t) * TRAJ_STEPS), TRAJ_STEPS - 1);
    var gi, gj, px, py, v, vl, ex, ey, i, j, path, cp, col, prev, by, wNorm, maxW, note, bx, blw, bw, bh, w;
    var nCols = isPhone ? 9 : 12, nRows = isPhone ? 7 : 8;
    var arrowL = isPhone ? 15 : 19;

    ctx.clearRect(0, 0, LW, LH);
    ctx.fillStyle = BG; ctx.fillRect(0, 0, LW, LH);

    // divider
    ctx.beginPath(); ctx.moveTo(0, MAIN_H); ctx.lineTo(LW, MAIN_H);
    ctx.strokeStyle = FRAME; ctx.lineWidth = 0.6; ctx.stroke();

    // velocity field
    for(gi = 0; gi < nCols; gi++){
      var ta = 1 - gi / nCols;
      px = xAt(ta);
      for(gj = 0; gj < nRows; gj++){
        py = 22 + gj * (MAIN_H - 36) / (nRows - 1);
        v  = {x: X1 - X0, y: velocity(py, ta, sc.modes)};
        vl = Math.sqrt(v.x*v.x + v.y*v.y);
        ex = px + v.x / vl * arrowL; ey = py + v.y / vl * arrowL;
        ctx.globalAlpha = Math.abs(ta - t) < 0.06 ? 0.95 : 0.34;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey);
        ctx.strokeStyle = AMBER; ctx.lineWidth = 1.1; ctx.stroke();
        arrowHead(ex, ey, Math.atan2(v.y, v.x), 4.5, AMBER);
        ctx.globalAlpha = 1;
      }
    }

    // cloud trails
    for(i = 0; i < sc.cloudPaths.length; i++){
      path = sc.cloudPaths[i];
      if(stepIdx < 2) continue;
      ctx.beginPath();
      for(j = 0; j <= stepIdx && j < path.length; j++){
        if(j === 0) ctx.moveTo(path[j].x, path[j].y);
        else        ctx.lineTo(path[j].x, path[j].y);
      }
      ctx.strokeStyle = dark ? 'rgba(216,212,204,0.06)' : 'rgba(58,56,51,0.07)';
      ctx.lineWidth = 1; ctx.stroke();
      cp = path[Math.min(stepIdx, path.length - 1)];
      ctx.beginPath(); ctx.arc(cp.x, cp.y, 1.8, 0, Math.PI*2);
      ctx.fillStyle = dark ? 'rgba(216,212,204,0.20)' : 'rgba(58,56,51,0.18)'; ctx.fill();
    }

    // exact marginal paths
    for(i = 0; i < sc.exactPaths.length; i++){
      path = sc.exactPaths[i];
      col  = n === 1 ? PAL[0] : PAL[i % PAL.length];
      if(stepIdx >= 2){
        ctx.beginPath();
        for(j = 0; j <= stepIdx && j < path.length; j++){
          if(j === 0) ctx.moveTo(path[j].x, path[j].y);
          else        ctx.lineTo(path[j].x, path[j].y);
        }
        ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.globalAlpha = 0.9; ctx.stroke();
        ctx.globalAlpha = 1;
      }
      cp = path[Math.min(stepIdx, path.length - 1)];
      ctx.beginPath(); ctx.arc(cp.x, cp.y, isPhone ? 4.8 : 5.5, 0, Math.PI*2);
      ctx.fillStyle = col; ctx.globalAlpha = 0.94; ctx.fill(); ctx.globalAlpha = 1;
      if(stepIdx > 5 && stepIdx < path.length - 1){
        prev = path[Math.max(0, stepIdx - 5)];
        arrowHead(cp.x, cp.y, Math.atan2(cp.y - prev.y, cp.x - prev.x), 7.5, col);
      }
    }

    // 1-step ghost
    if(n > 1){
      ctx.beginPath(); ctx.arc(sc.ghost.x, sc.ghost.y, 5.5, 0, Math.PI*2);
      ctx.strokeStyle = ROSE; ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.38; ctx.fillStyle = ROSE; ctx.fill(); ctx.globalAlpha = 1;
      var gLbl = '1-step lands here';
      ctx.font = '10.5px Inter,system-ui,sans-serif';
      var gW = ctx.measureText(gLbl).width;
      var gX = Math.min(LW - 4, sc.ghost.x + 12), gY = sc.ghost.y + 19;
      ctx.fillStyle = BG; ctx.globalAlpha = 0.88;
      ctx.fillRect(gX - gW - 3, gY - 10, gW + 6, 13);
      ctx.globalAlpha = 0.92; ctx.textAlign = 'right';
      ctx.fillStyle = ROSE;
      ctx.fillText(gLbl, gX, gY);
      ctx.globalAlpha = 1;
    }

    // candidates
    var CLUSTER_NAMES = ['cat','dog','car','bird','boat'];
    for(i = 0; i < sc.modes.length; i++){
      col = PAL[i % PAL.length];
      ctx.beginPath(); ctx.arc(X1, sc.modes[i], 4.8, 0, Math.PI*2);
      ctx.fillStyle = col; ctx.fill();
      ctx.font = '11.5px Inter,system-ui,sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(n === 1 ? (isPhone ? 'data' : 'data (x₀)') : CLUSTER_NAMES[i], X1 + 9, sc.modes[i] + 4);
    }

    // noise Gaussian bell
    var noiseSig = NSD, noiseBMaxW = isPhone ? 16 : 22, noiseX2 = X0, noiseCY = MAIN_H / 2;
    ctx.beginPath();
    ctx.moveTo(noiseX2, noiseCY - noiseSig * 2.1);
    for(var ns = 0; ns <= 32; ns++){
      var ndy = -noiseSig * 2.1 + ns * (noiseSig * 4.2 / 32);
      ctx.lineTo(noiseX2 + noiseBMaxW * Math.exp(-(ndy*ndy)/(2*noiseSig*noiseSig)), noiseCY + ndy);
    }
    ctx.lineTo(noiseX2, noiseCY + noiseSig * 2.1);
    ctx.closePath();
    ctx.fillStyle = dark ? 'rgba(216,212,204,0.07)' : 'rgba(58,56,51,0.06)'; ctx.fill();
    ctx.strokeStyle = FRAME; ctx.lineWidth = 1; ctx.stroke();
    ctx.font = '11px Inter,system-ui,sans-serif'; ctx.textAlign = 'right';
    ctx.fillStyle = INK_M;
    ctx.fillText('noise', noiseX2 - 5, noiseCY - 3);
    ctx.fillText('(x₁)', noiseX2 - 5, noiseCY + 10);

    // corner labels
    ctx.font = '11px Inter,system-ui,sans-serif';
    ctx.fillStyle = INK_M; ctx.textAlign = 'left';
    ctx.fillText('t = ' + t.toFixed(2), 4, 13);
    ctx.fillStyle = AMBER; ctx.globalAlpha = 0.85; ctx.textAlign = 'right';
    ctx.fillText('velocity field', LW - 4, 13);
    ctx.globalAlpha = 1;

    // weight bars (n > 1 only)
    var PY = MAIN_H + 8;
    if(n > 1){
      var midI = Math.floor(sc.exactPaths.length / 2);
      cp = sc.exactPaths[midI][Math.min(stepIdx, sc.exactPaths[midI].length - 1)];
      wNorm = weights(cp.y, Math.max(1 - stepIdx / TRAJ_STEPS, 0), sc.modes);

      ctx.font = '11px Inter,system-ui,sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = INK_S;
      ctx.fillText('middle particle: pull from each candidate', 4, PY + 11);

      bx = 4; blw = isPhone ? 88 : 94;
      bw = isPhone ? (LW - bx - blw - 6) : 196;
      bh = 10;
      var rowStep = isPhone ? 15 : 16;
      maxW = 0;
      for(i = 0; i < n; i++){
        w = wNorm[i];
        if(w > maxW) maxW = w;
        col = PAL[i % PAL.length];
        by = PY + 20 + i * rowStep;
        ctx.fillStyle = FRAME;
        ctx.fillRect(bx + blw, by, bw, bh);
        ctx.fillStyle = col; ctx.globalAlpha = 0.8;
        ctx.fillRect(bx + blw, by, Math.max(0, bw * w), bh);
        ctx.globalAlpha = 1;
        ctx.font = '11px Inter,system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = col;
        var cname = CLUSTER_NAMES[i] || ('c' + (i+1));
        ctx.fillText('w' + (i+1) + ' (' + cname + ')', bx, by + bh - 1);
        ctx.textAlign = 'right'; ctx.fillStyle = INK_M;
        ctx.fillText((w * 100).toFixed(0) + '%', bx + blw - 6, by + bh - 1);
      }

      note = maxW > 0.9 ? 'committed to one candidate'
           : maxW > 0.45 ? 'concentrating: ambiguity resolving'
           :               'near-equal: destination unknown';
      ctx.font = 'italic 11px Inter,system-ui,sans-serif';
      ctx.fillStyle = INK_M;
      if(isPhone){
        ctx.textAlign = 'left';
        ctx.fillText(note, 4, PY + 20 + n * rowStep + 10);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText(note, bx + blw + bw + 14, PY + 29);
      }
    }

    // progress bar
    var pbarX = 4, pbarW = LW - 8, pbarY = LH - 17;
    ctx.fillStyle = FRAME;
    ctx.fillRect(pbarX, pbarY, pbarW, 2.5);
    ctx.fillStyle = PAL[0]; ctx.globalAlpha = 0.78;
    ctx.fillRect(pbarX, pbarY, (1 - t) * pbarW, 2.5);
    ctx.globalAlpha = 1;
    ctx.font = '11px Inter,system-ui,sans-serif'; ctx.fillStyle = INK_M;
    ctx.textAlign = 'left';  ctx.fillText('noise t = 1', pbarX, pbarY + 14);
    ctx.textAlign = 'right'; ctx.fillText('data t = 0',  pbarX + pbarW, pbarY + 14);
  }

  function redraw(){ drawScene(scenarios[nActive], tVal); updateCap(); }

  function updateCap(){
    var caps1 = [
      [1.0, 0.0, 'One candidate: every arrow points straight at it, so paths are straight lines and a single step from any noise point lands exactly on the data.']
    ];
    var capsM = [
      [1.0, 0.60, 'Near t = 1 every candidate is still possible, so the field points at their average. Nothing has been chosen yet.'],
      [0.60, 0.15, 'Partway through, one candidate pulls ahead and the paths fan apart. One big step from t = 1 would have kept the first average direction and landed in between.'],
      [0.15, 0.0, 'Near t = 0 each particle has settled on one candidate. The dashed ring shows where a single step from t = 1 would have landed: on none of them.']
    ];
    var caps = nActive === 1 ? caps1 : capsM;
    var text = caps[caps.length - 1][2], k;
    for(k = 0; k < caps.length; k++){
      if(tVal <= caps[k][0] && tVal >= caps[k][1]){ text = caps[k][2]; break; }
    }
    document.getElementById('mvCapL').textContent = text;
  }

  function animate(ts){
    if(!animStart) animStart = ts;
    var elapsed = (ts - animStart) % ANIM_DUR;
    tVal = 1 - elapsed / ANIM_DUR;
    document.getElementById('mvScrub').value = Math.round(tVal * 100);
    document.getElementById('mvTout').textContent = tVal.toFixed(2);
    redraw();
    if(animating) rafId = requestAnimationFrame(animate);
  }

  function stopAnim(){
    animating = false; animStart = null;
    if(rafId){ cancelAnimationFrame(rafId); rafId = null; }
    document.getElementById('mvPlay').innerHTML = '&#9654; play';
  }

  document.getElementById('mvPlay').addEventListener('click', function(){
    if(animating){ stopAnim(); return; }
    animating = true;
    document.getElementById('mvPlay').innerHTML = '&#9209; stop';
    animStart = null;
    var curT = tVal;
    rafId = requestAnimationFrame(function(ts){
      animStart = ts - (1 - curT) * ANIM_DUR;
      rafId = requestAnimationFrame(animate);
    });
  });

  document.getElementById('mvScrub').addEventListener('input', function(){
    stopAnim();
    tVal = parseInt(this.value) / 100;
    document.getElementById('mvTout').textContent = tVal.toFixed(2);
    redraw();
  });

  function setN(n){
    nActive = n;
    var btns = document.querySelectorAll('.mv-nbtn');
    for(var b = 0; b < btns.length; b++) btns[b].setAttribute('aria-pressed', 'false');
    var ids = {1:'mvN1', 3:'mvN3', 5:'mvN5'};
    if(ids[n]) document.getElementById(ids[n]).setAttribute('aria-pressed', 'true');
    setupCanvas();
    rebuildScenarios();
    redraw();
  }
  document.getElementById('mvN1').addEventListener('click', function(){ setN(1); });
  document.getElementById('mvN3').addEventListener('click', function(){ setN(3); });
  document.getElementById('mvN5').addEventListener('click', function(){ setN(5); });

  function onLayout(){ setupCanvas(); rebuildScenarios(); redraw(); }
  window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change', onLayout);
  window.addEventListener('resize', onLayout);
  if (document.fonts) document.fonts.ready.then(onLayout);

  requestAnimationFrame(function(){ setN(1); });
})();
</script>

So flow matching has a simple training objective and slow inference, because the marginal field it learns is curved and has to be followed in small steps. The rest of this post is about recovering fast inference without giving up that training simplicity. There are two approaches:

1. **Jump to the endpoint directly.** Learn a function that maps any trajectory point straight to $x_0$.
2. **Jump to any point, not just the endpoint.** Learn a two-time function that goes from any $t$ to any $s < t$ in one step. This is the flow map idea, and the more general goal most of this post is about.

---

## Consistency models

Consistency models <sup class="cite"><a href="#ref-song2023">[2]</a></sup> were the first method to generate competitive samples in a single step. Instead of learning a velocity and integrating it, they learn the endpoint map directly, a function $f_\theta$ that sends any point on a trajectory to that trajectory's clean endpoint $x_0$:

<div class="eq">$$f_\theta(z_t,\, t) \;=\; x_0 \qquad \text{for all } t \text{ on the same trajectory}$$</div>

Applied once from pure noise, this lands directly on a clean image. Drawn along one trajectory:

<div class="trajectory-sketch" role="img" aria-label="One PF-ODE trajectory from noise z_1 to data x_0; f theta maps each noisy point to the same x_0, and is the identity at x_0."><pre>same trajectory:

noise side                         clean side
z_1  ─────── z_t ─────── z_s ─────── x_0

f_θ(z_1, 1) → x_0
f_θ(z_t, t) → x_0
f_θ(z_s, s) → x_0
f_θ(x_0, 0) → x_0</pre></div>

For this to work, the function needs two properties. The **boundary condition**: at $t = 0$ (or, more precisely, a small cutoff $\varepsilon$ near zero) the function must be the identity, $f_\theta(x_0, \varepsilon) = x_0$. A clean image maps to itself. Without this anchor the network can satisfy the rest of the loss by collapsing to a constant.

The **consistency condition**: any two points on the *same* PF-ODE trajectory must map to the same $x_0$. Two different noisy versions of one clean image, fed through the network, should produce identical outputs. Without it the function is only pinned down locally and never becomes globally coherent. The figure below shows this: every point along one trajectory maps to the same destination.

<figure class="fig-paper">
<div class="fig-paper-title">From the paper · Song et al. 2023, Fig. 1</div>
<img src="https://ar5iv.labs.arxiv.org/html/2303.01469/assets/figures/scheme.jpg"
     alt="Figure 1 from Song et al. (2023). A row of images along the probability flow ODE from clean data (a dog) at t=0 progressively to pure noise at t=T. Red arrows below show the consistency function f_theta mapping multiple noisy intermediate points (x_t, x_t', x_T) all back to the same clean endpoint x_0.">
</figure>

Building $f_\theta$ so the boundary identity actually holds takes some care. The naive way is piecewise: set $f_\theta(x, t) = x$ at $t = \varepsilon$ and $f_\theta(x, t) = F_\theta(x, t)$ otherwise, with $F_\theta$ a free neural network. That works for the discrete-time loss but breaks under continuous-time training, since the function is no longer differentiable at $\varepsilon$.

The fix is to build the identity into the architecture with a skip / output split:

<div class="eq">$$f_\theta(x, t) \;=\; c_\text{skip}(t)\, x \;+\; c_\text{out}(t)\, F_\theta(x, t)$$</div>
<div class="eq-label">Two scalar schedules $c_\text{skip}(t)$ and $c_\text{out}(t)$ are differentiable functions of $t$ designed so that $c_\text{skip}(\varepsilon) = 1$ and $c_\text{out}(\varepsilon) = 0$.</div>

At $t = \varepsilon$ the formula collapses to $f_\theta(x, \varepsilon) = 1 \cdot x + 0 \cdot F_\theta = x$, so the boundary condition holds by construction and the loss never has to enforce it. And since $c_\text{skip}$, $c_\text{out}$, and $F_\theta$ are all differentiable in $t$, so is $f_\theta$, which is exactly what continuous-time training needs.

The specific functional forms for $c_\text{skip}$ and $c_\text{out}$ are inherited directly from the EDM (elucidating diffusion models) preconditioning <sup class="cite"><a href="#ref-karras2022">[10]</a></sup>.[^edm-precond]

[^edm-precond]: EDM uses these schedules to keep the network's input and output magnitudes well-conditioned across noise levels (specifically $c_\text{skip}(t) = \sigma_\text{data}^2 / (\sigma_\text{data}^2 + t^2)$ and $c_\text{out}(t) = t \cdot \sigma_\text{data} / \sqrt{\sigma_\text{data}^2 + t^2}$ in the EDM noise parameterisation, where $t$ is the noise level itself and runs up to about 80 rather than 1; consistency models replace $t$ by $t-\varepsilon$ in $c_\text{skip}$ and in the numerator of $c_\text{out}$, so the identity is exact at $\varepsilon$, and the plot uses $\sigma_\text{data} = 0.5$). Borrowing them lets consistency models drop into existing diffusion architectures with no structural changes, just a different head and loss.

Far out in the noise the skip weight is near zero, so the network writes almost the whole answer. As the sample gets cleaner the skip weight climbs to exactly one and the output weight drops to exactly zero, so the input passes straight through.

<figure class="fig-card">
<div class="fig-card-title">How much of the input passes straight through</div>
<div class="fig-card-inner">
<svg class="cskip-svg" viewBox="0 0 520 224" role="img" style="font-family:var(--font-sans);">
<title>Schedule weights c_skip and c_out against noise level</title>
<desc>At high noise c_skip is near 0 and c_out is near one half. As the noise level falls to epsilon, c_skip rises to exactly 1 and c_out falls to exactly 0.</desc>
<line x1="44" y1="30" x2="496" y2="30" stroke="var(--grid)" stroke-width="1"/>
<line x1="44" y1="99" x2="496" y2="99" stroke="var(--grid)" stroke-width="1"/>
<line x1="44" y1="168" x2="496" y2="168" stroke="var(--fig-frame)" stroke-width="1.2"/>
<text class="ck-tick" x="36" y="34" text-anchor="end">1</text>
<text class="ck-tick" x="36" y="103" text-anchor="end">½</text>
<text class="ck-tick" x="36" y="172" text-anchor="end">0</text>
<path d="M44.0 168.0 L51.1 168.0 L58.1 168.0 L65.2 168.0 L72.2 168.0 L79.3 168.0 L86.4 168.0 L93.4 167.9 L100.5 167.9 L107.6 167.9 L114.6 167.9 L121.7 167.8 L128.8 167.7 L135.8 167.6 L142.9 167.4 L149.9 167.2 L157.0 166.9 L164.1 166.5 L171.1 165.9 L178.2 165.1 L185.2 164.1 L192.3 162.6 L199.4 160.5 L206.4 157.8 L213.5 154.2 L220.6 149.5 L227.6 143.6 L234.7 136.2 L241.8 127.3 L248.8 117.2 L255.9 106.2 L262.9 94.7 L270.0 83.5 L277.1 73.1 L284.1 63.9 L291.2 56.1 L298.2 49.7 L305.3 44.7 L312.4 40.9 L319.4 37.9 L326.5 35.8 L333.6 34.2 L340.6 33.0 L347.7 32.1 L354.8 31.5 L361.8 31.1 L368.9 30.8 L375.9 30.5 L383.0 30.4 L390.1 30.3 L397.1 30.2 L404.2 30.1 L411.2 30.1 L418.3 30.1 L425.4 30.0 L432.4 30.0 L439.5 30.0 L446.6 30.0 L453.6 30.0 L460.7 30.0 L467.8 30.0 L474.8 30.0 L481.9 30.0 L488.9 30.0 L496.0 30.0" fill="none" stroke="var(--fig-blue)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M44.0 99.0 L51.1 99.0 L58.1 99.0 L65.2 99.0 L72.2 99.0 L79.3 99.0 L86.4 99.0 L93.4 99.0 L100.5 99.0 L107.6 99.0 L114.6 99.0 L121.7 99.1 L128.8 99.1 L135.8 99.1 L142.9 99.2 L149.9 99.2 L157.0 99.3 L164.1 99.4 L171.1 99.6 L178.2 99.8 L185.2 100.0 L192.3 100.4 L199.4 100.9 L206.4 101.7 L213.5 102.6 L220.6 103.9 L227.6 105.5 L234.7 107.6 L241.8 110.2 L248.8 113.2 L255.9 116.8 L262.9 120.8 L270.0 125.1 L277.1 129.5 L284.1 133.9 L291.2 138.0 L298.2 141.9 L305.3 145.5 L312.4 148.7 L319.4 151.5 L326.5 153.9 L333.6 156.0 L340.6 157.9 L347.7 159.4 L354.8 160.8 L361.8 161.9 L368.9 162.9 L375.9 163.7 L383.0 164.4 L390.1 165.0 L397.1 165.5 L404.2 165.9 L411.2 166.3 L418.3 166.6 L425.4 166.8 L432.4 167.1 L439.5 167.2 L446.6 167.4 L453.6 167.5 L460.7 167.6 L467.8 167.7 L474.8 167.8 L481.9 167.9 L488.9 168.0 L496.0 168.0" fill="none" stroke="var(--fig-amber)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
<text class="ck-tick" x="44" y="187" text-anchor="start">80</text>
<text class="ck-tick" x="260.5" y="187" text-anchor="middle">0.5</text>
<text class="ck-tick" x="496" y="187" text-anchor="end">ε = 0.002</text>
<text class="ck-axis-lbl" x="44" y="211" text-anchor="start">noisy</text>
<text class="ck-tick" x="270" y="211" text-anchor="middle">noise level t (log scale)</text>
<text class="ck-axis-lbl" x="496" y="211" text-anchor="end">clean</text>
<text class="ck-series" fill="var(--fig-blue-ink)" x="430" y="20" text-anchor="end">skip weight</text>
<text class="ck-series" fill="var(--fig-amber-ink)" x="128" y="88" text-anchor="middle">output weight</text>
</svg>
</div>
</figure>

<span id="enforcing-consistency-via-self-distillation"></span>

Which trajectory a given $z_t$ belongs to is never directly observed, so the pairs of points that should agree cannot be enumerated directly. The workaround is to take two *adjacent* points on the same trajectory, $z_t$ and $z_{t-\Delta}$ a small step apart, and require their predictions to match:

<div class="eq">$$\mathcal{L}_\text{CD} \;=\; \mathbb{E}\,\bigl\lVert f_\theta(z_t,\,t) \;-\; \operatorname{sg}\!\bigl(f_{\theta^-}(z_{t-\Delta},\,t-\Delta)\bigr) \bigr\rVert^2$$</div>
<div class="eq-label">sg = stop-gradient. $\theta^-$ = EMA copy of $\theta$, updated slowly as $\theta^- \leftarrow m\,\theta^- + (1-m)\,\theta$.</div>

The EMA copy $\theta^-$ updates slowly, typically $m \approx 0.99$, so the target moves at about 1% of the main network's speed. If both sides of the loss moved together, they could chase each other into the constant solution from before; the stop-gradient breaks that symmetry, so gradients flow only through the left side and $\theta$ chases a target that drifts slowly underneath it. Same *target network* trick that stabilised [DQN](https://arxiv.org/abs/1312.5602).[^dqn-target]

[^dqn-target]: In DQN, a Q-network regressing toward a target computed by itself chases a moving goalpost and can diverge; freezing a lagged copy as the target long enough to aim at fixed the same failure mode there.

Getting the adjacent point $z_{t-\Delta}$ requires one step of the PF-ODE, and this is where the teacher/student framing becomes explicit. In consistency *distillation* (CD), a pretrained diffusion model is the teacher: it provides reliable one-step ODE moves onto the true trajectory, and the student learns to jump straight to $x_0$ from any point on them. In consistency *training* (CT) there is no teacher; the network produces its own one-step moves, which adds noise and makes training harder to stabilise. CD converges faster and produces better results; CT drops the teacher dependency but needs more careful engineering.

A note on language, since three different things in this post get called "teacher." **Data supervision** is clean targets read straight from training pairs, like flow matching's $v = x_1 - x_0$. A **pretrained teacher** is a separately trained external network, the kind used in CD. The **EMA copy** $\theta^-$ is the network's own slow-moving lag of itself. That is exactly how CT and CD differ: CT has only the EMA copy, CD has both. From here on I'll say "EMA copy" and "pretrained teacher" to keep them apart, since later methods lean on one or the other.

### The discretisation curriculum

The choice of $\Delta$ hides a tradeoff. Divide the time axis into $N$ steps, with adjacent training pairs one step apart, so $\Delta = 1/N$.

Small $N$ means a large gap. The two points are far apart on the trajectory, so the signal is strong, but a large ODE step carries large discretisation error and $z_{t-\Delta}$ only approximately lands on the true trajectory. The network is then trained to match a target that is itself a bit wrong.

Large $N$ means a small gap. A tiny ODE step is nearly exact, so the targets are accurate, but the two points are so close that their predictions already agree and the gradient is too small to learn from.

Neither extreme works. The remedy is a curriculum: start small (strong signal, rough targets), then grow $N$ (weak signal, accurate targets), so the network learns a coarse consistency function and refines it. Slide $N$ in the demo below: at $N=1$ the Euler step from $z_t$ falls far off the true curve (large red gap, strong gradient); at $N=8$ it tracks the curve, but each pair has little left to teach.

<figure class="fig-card">
<div class="fig-card-title">Discretisation tradeoff: signal vs target accuracy</div>
<div class="fig-card-inner">
<div class="fig-ctrl-row">
  <button id="playDisc" class="btn">&#9654; play</button>
  <div class="fig-ctrl-slider">
    <label for="nSteps" class="fig-ctrl-label">steps N</label>
    <input type="range" min="1" max="8" value="1" step="1" id="nSteps" oninput="drawDisc()">
    <span id="nStepsOut" class="fig-ctrl-val">N = 1</span>
  </div>
</div>
<canvas id="cvDisc" style="width:100%;display:block;border-radius:4px;"></canvas>
<p id="discCap" class="fig-demo-note">N = 1: one step covers the whole trajectory. Following the starting velocity all the way misses the data by a lot. Strong training signal, wrong target.</p>
</div>
<figcaption>Arrows show the local velocity at each time step. The red gap is the error of a single Euler step along that tangent.</figcaption>
</figure>

<script>
(function(){
  const cv = document.getElementById('cvDisc');
  let LW = 608, LH = 216, isPhone = false;
  const ctx = cv.getContext('2d');
  function setupDisc(){
    const dpr = window.devicePixelRatio || 1;
    LW = Math.max(280, Math.round(cv.clientWidth || 608));
    isPhone = LW < 460;
    LH = isPhone ? 186 : 216;
    cv.width = Math.round(LW * dpr); cv.height = Math.round(LH * dpr);
    cv.style.height = LH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  requestAnimationFrame(()=>{ setupDisc(); draw(); });
  window.addEventListener('resize', ()=>{ setupDisc(); draw(); });
  if (document.fonts) document.fonts.ready.then(()=>{ setupDisc(); draw(); });

  function pts(){
    const padX = isPhone ? 24 : 48;
    const topY = isPhone ? 46 : 52;
    const midY = isPhone ? 124 : 132;
    return {
      P0: {x: padX, y: topY},
      P1: {x: LW / 2, y: midY},
      P2: {x: LW - padX, y: topY}
    };
  }
  function truePt(s){
    const {P0, P1, P2} = pts();
    return {
      x:(1-s)*(1-s)*P0.x + 2*(1-s)*s*P1.x + s*s*P2.x,
      y:(1-s)*(1-s)*P0.y + 2*(1-s)*s*P1.y + s*s*P2.y
    };
  }
  function trueTangent(s){
    const {P0, P1, P2} = pts();
    return { x: 2*(1-s)*(P1.x-P0.x) + 2*s*(P2.x-P1.x), y: 2*(1-s)*(P1.y-P0.y) + 2*s*(P2.y-P1.y) };
  }

  function arrowHead(x,y,angle,size,color){
    ctx.beginPath();
    ctx.moveTo(x,y);
    ctx.lineTo(x-size*Math.cos(angle-0.3),y-size*Math.sin(angle-0.3));
    ctx.lineTo(x-size*Math.cos(angle+0.3),y-size*Math.sin(angle+0.3));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }

  function draw(){
    const N=parseInt(document.getElementById('nSteps').value);
    document.getElementById('nStepsOut').textContent='N = '+N;
    const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const bg=css('--fig-panel');
    const trueCurveColor=css('--fig-frame');
    const muted=css('--fig-ink-mute');
    const blue=css('--fig-blue'), red=css('--fig-rose'), teal=css('--fig-sage'), amber=css('--fig-amber');

    ctx.clearRect(0,0,LW,LH);
    ctx.fillStyle=bg; ctx.fillRect(0,0,LW,LH);

    const trueRes=120;
    ctx.beginPath();
    for(let i=0;i<=trueRes;i++){
      const p=truePt(i/trueRes);
      if(i===0) ctx.moveTo(p.x,p.y); else ctx.lineTo(p.x,p.y);
    }
    ctx.strokeStyle=trueCurveColor; ctx.lineWidth=2.5; ctx.setLineDash([]); ctx.stroke();

    for(let i=0;i<N;i++){
      const s0=i/N, s1=(i+1)/N;
      const start=truePt(s0);
      const trueNext=truePt(s1);
      const tang=trueTangent(s0);
      const tl=Math.sqrt(tang.x**2+tang.y**2);

      const ds=s1-s0;
      const eulerEnd={x:start.x+tang.x*ds, y:start.y+tang.y*ds};

      const arrowLen=Math.min(isPhone?28:38, (isPhone?22:30)/N+14);
      const vtx=start.x+tang.x/tl*arrowLen, vty=start.y+tang.y/tl*arrowLen;
      ctx.beginPath(); ctx.moveTo(start.x,start.y); ctx.lineTo(vtx,vty);
      ctx.strokeStyle=amber; ctx.lineWidth=1.6; ctx.setLineDash([]); ctx.stroke();
      arrowHead(vtx,vty,Math.atan2(tang.y,tang.x),6.5,amber);

      ctx.beginPath(); ctx.moveTo(start.x,start.y); ctx.lineTo(eulerEnd.x,eulerEnd.y);
      ctx.strokeStyle=blue; ctx.lineWidth=1.8; ctx.setLineDash([4,3]); ctx.stroke();
      ctx.setLineDash([]);

      const err=Math.sqrt((eulerEnd.x-trueNext.x)**2+(eulerEnd.y-trueNext.y)**2);
      if(err>1){
        ctx.beginPath(); ctx.moveTo(trueNext.x,trueNext.y); ctx.lineTo(eulerEnd.x,eulerEnd.y);
        ctx.strokeStyle=red; ctx.lineWidth=1.6; ctx.setLineDash([2,2]); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(eulerEnd.x,eulerEnd.y,3.8,0,Math.PI*2);
        ctx.fillStyle=blue; ctx.fill();
      }

      ctx.beginPath(); ctx.arc(start.x,start.y,4.8,0,Math.PI*2);
      ctx.fillStyle=i===0?muted:trueCurveColor;
      ctx.strokeStyle=muted; ctx.lineWidth=1; ctx.fill(); ctx.stroke();
    }

    const noiseEnd=truePt(0), dataEnd=truePt(1);
    ctx.beginPath(); ctx.arc(noiseEnd.x,noiseEnd.y,6.5,0,Math.PI*2);
    ctx.fillStyle=muted; ctx.fill();
    ctx.beginPath(); ctx.arc(dataEnd.x,dataEnd.y,6.5,0,Math.PI*2);
    ctx.fillStyle=teal; ctx.fill();

    ctx.font='11.5px Inter,system-ui,sans-serif'; ctx.setLineDash([]);
    ctx.fillStyle=muted; ctx.textAlign='left';
    ctx.fillText('x₁  noise (t = 1)', Math.max(4, noiseEnd.x-10), noiseEnd.y-16);
    ctx.fillStyle=teal; ctx.textAlign='right';
    ctx.fillText('x₀  data (t = 0)', Math.min(LW-4, dataEnd.x+10), dataEnd.y-16);
    ctx.fillStyle=muted; ctx.textAlign='center';
    ctx.fillText('true PF-ODE trajectory', LW/2, truePt(0.5).y - 18);
    ctx.fillStyle=amber; ctx.textAlign='left';
    ctx.fillText('local velocity', Math.max(4, noiseEnd.x-4), noiseEnd.y + (isPhone ? 46 : 48));
    if(N<5){
      ctx.fillStyle=red;
      const gap=truePt(1/N), end=truePt(0), v=trueTangent(0);
      ctx.textAlign=N===1?'right':'left';
      ctx.fillText('error',gap.x+(N===1?-10:8),(gap.y+end.y+v.y/N)/2+4);
    }

    const caps=[
      'N = 1: one step covers the whole trajectory. Following the starting velocity all the way misses the data by a lot. Strong training signal, wrong target.',
      'N = 2: each step is half as long, and each error is about a quarter of the size. Still a rough target.',
      'N = 3: errors keep shrinking with the square of the step.',
      'N = 4: the steps follow the curve much better, so the targets are getting accurate.',
      'N = 5: small steps, small errors, and a weaker training signal from each pair.',
      'N = 6: targets are nearly on the true curve.',
      'N = 7: almost no visible gap, and little left to learn from each pair.',
      'N = 8: each error is 1/64 of the one at N = 1. In practice the curriculum keeps going, to a hundred steps or more.',
    ];
    document.getElementById('discCap').textContent=caps[N-1];
  }

  window.drawDisc=draw;

  let playTimer=null;
  const playBtn=document.getElementById('playDisc');
  const slider=document.getElementById('nSteps');
  function stopPlay(){if(playTimer){clearInterval(playTimer);playTimer=null;}playBtn.textContent='▶ play';}
  playBtn.addEventListener('click',()=>{
    if(playTimer){stopPlay();return;}
    playBtn.textContent='⏹ stop';
    let dir=1;
    playTimer=setInterval(()=>{
      let v=parseInt(slider.value)+dir;
      if(v>8){v=8;dir=-1;} else if(v<1){v=1;dir=1;}
      slider.value=v; draw();
    },800);
  });

  draw();
  if (document.fonts) document.fonts.ready.then(draw);
  window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change',draw);
})();
</script>

### Discrete and continuous time
{: #discrete-time-vs-continuous-time}

What I described above is the *discrete-time* formulation: pick a grid of $N$ noise levels, define adjacent pairs on that grid, and run the curriculum on $N$. The grid exists only because the consistency condition cannot be enforced over a continuum, only at sampled pairs of points, and the curriculum on $N$ is there to manage the bias-variance tradeoff the grid introduces.

The *continuous-time* formulation removes the grid. Differentiating the consistency condition $f(z_t, t) = f(z_{t-\Delta}, t-\Delta)$ as $\Delta \to 0$ gives a PDE-style identity, $\partial_t f + v(z_t, t) \cdot \partial_z f = 0$ along the PF-ODE,[^cm-pde] which the loss enforces at sampled $(z_t, t)$ pairs with no adjacent point and no grid to schedule. sCT and sCD, the simplified continuous-time variants of CT and CD <sup class="cite"><a href="#ref-sct2024">[9]</a></sup>, use this and produce sharper results, since the finite-$\Delta$ bias is gone. The cost is a Jacobian-vector product (JVP) to compute $\partial_z f \cdot v$: forward-mode autodiff gives it in one modified forward pass without ever forming the full Jacobian.[^jvp-primer] MeanFlow reuses the same machinery later.

[^cm-pde]: Where the PDE comes from: differentiate $f(z_t, t) = f(z_{t-\Delta}, t-\Delta)$ with respect to $\Delta$ at $\Delta = 0$. The right side gives $-\partial_t f - \partial_z f \cdot (dz/dt)$. Along the PF-ODE, $dz/dt$ is the velocity $v(z_t, t)$. Setting the derivative to zero (so consistency holds for *every* small $\Delta$, not just at sampled pairs) gives $\partial_t f + v(z_t, t) \cdot \partial_z f = 0$. This is the transport equation for $f$ along the flow, the method-of-characteristics statement that $f$ is constant along PF-ODE trajectories.

[^jvp-primer]: The <a href="https://docs.jax.dev/en/latest/notebooks/autodiff_cookbook.html" target="_blank" rel="noopener noreferrer">JAX autodiff cookbook</a> is a good primer on JVPs and forward-mode autodiff if you want a refresher.

Both formulations are hard to train in their basic form. iCT (improved consistency training) <sup class="cite"><a href="#ref-ict2023">[3]</a></sup> closed much of the gap to diffusion with a set of stability fixes: pseudo-Huber losses, a lognormal noise schedule, and progressive discretisation step doubling.[^ict-tricks] All of that tuning is needed because of how the training target is defined.

[^ict-tricks]: Briefly: *pseudo-Huber* is a smooth approximation to the Huber loss, which behaves like $L_2$ near zero and like $L_1$ further out; it cuts the variance contribution from a few large errors that otherwise destabilise consistency training. The *lognormal noise schedule* concentrates training samples around noise levels where the loss is most informative, instead of uniformly over $t$. *Progressive step doubling* runs the discretisation curriculum on a $\log_2 N$ schedule, doubling $N$ at preset training milestones rather than tuning a continuous ramp. iCT also removes the EMA on the target network (setting its decay to zero, so the target is a stop-gradient copy of the *current* weights rather than a slowly-tracking lag), which is a more important change than its placement in the trick list suggests.

The training target here is always *behavioural*: it constrains what the network outputs at adjacent pairs of points, not what the underlying field should be. There is no ground truth for $f(z_t, t)$ independent of the network. The optimal function is defined only implicitly, through the consistency and boundary conditions, and the only way to learn it is to have the network agree with itself across adjacent pairs. That is inherently noisy and sensitive to hyperparameters.

Consistency models can also only go to one place, the endpoint $x_0$. There is no way to ask for a jump to an intermediate point, so multi-step generation means running the network repeatedly and renoising between evaluations, which does not use the trajectory at all. The natural fix is to let the jump function land anywhere, not just $x_0$.

---

## Consistency trajectory models
{: #consistency-trajectory-models-any-to-any-jumps}

CTM <sup class="cite"><a href="#ref-ctm2024">[4]</a></sup> generalises consistency models. Where a consistency function always jumps to the end of the PF-ODE trajectory, CTM lets it jump to *any* point along the way. This is the **two-time function**:

<div class="eq">$$G_\theta(z_t,\, t,\, s) \;=\; z_s$$</div>
<div class="eq-label">From any point $z_t$ at time $t$, jump to the state $z_s$ at time $s$. Consistency models are the special case $s=0$.</div>

With this object a sampler can take large or small steps, land at any intermediate point on the trajectory, and compose multiple jumps to refine a generation. For this to be well-posed, the function has to satisfy the **semigroup property**. A jump from $t$ to some intermediate $u$ followed by a jump from $u$ to $s$ should give the same result as a direct jump from $t$ to $s$:

<div class="eq">$$G_\theta(z_t,\, t,\, s) \;=\; G_\theta\!\bigl(G_\theta(z_t,\, t,\, u),\; u,\; s\bigr) \qquad \text{for any } u \in (s,t)$$</div>
<div class="eq-label">One large jump = two composed smaller jumps. Every flow-map method builds on this rule.</div>

Drag the split point $u$ in the figure below to see this in action: the direct jump (top arc) and the two-leg composition (bottom arcs) always end at the same destination, wherever the split falls.

<figure class="fig-card">
<div class="fig-card-title">Semigroup property: one jump = two composed jumps</div>
<div class="fig-card-inner">
<div class="fig-ctrl-row">
  <button id="playSemi" class="btn">&#9654; play</button>
  <div class="fig-ctrl-slider">
    <label for="splitPct" class="fig-ctrl-label">split u</label>
    <input type="range" min="15" max="85" value="40" step="1" id="splitPct" oninput="drawSemi()">
    <span id="splitOut" class="fig-ctrl-val">u = 0.40</span>
  </div>
</div>
<canvas id="cvSemi" style="width:100%;display:block;border-radius:4px;"></canvas>
<p class="fig-demo-note">Drag the split point. Both routes (direct and two-step) always land at the same destination.</p>
</div>
</figure>

<script>
(function(){
  const cv = document.getElementById('cvSemi');
  let LW = 608, LH = 212, isPhone = false;
  const ctx = cv.getContext('2d');
  function setupSemi(){
    const dpr = window.devicePixelRatio || 1;
    LW = Math.max(280, Math.round(cv.clientWidth || 608));
    isPhone = LW < 460;
    LH = isPhone ? 198 : 214;
    cv.width = Math.round(LW * dpr); cv.height = Math.round(LH * dpr);
    cv.style.height = LH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  requestAnimationFrame(()=>{ setupSemi(); draw(); });
  window.addEventListener('resize', ()=>{ setupSemi(); draw(); });
  if (document.fonts) document.fonts.ready.then(()=>{ setupSemi(); draw(); });

  function curvedArrow(x1,y1,x2,y2,bulge,color,lw){
    const mx=(x1+x2)/2, my=(y1+y2)/2;
    const dx=x2-x1, dy=y2-y1, len=Math.sqrt(dx*dx+dy*dy);
    const nx=-dy/len, ny=dx/len;
    const cpx=mx+nx*bulge, cpy=my+ny*bulge;
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.quadraticCurveTo(cpx,cpy,x2,y2);
    ctx.strokeStyle=color; ctx.lineWidth=lw; ctx.setLineDash([]); ctx.stroke();
    const ex=x2-cpx, ey=y2-cpy, el=Math.sqrt(ex*ex+ey*ey);
    const a=Math.atan2(ey/el,ex/el);
    ctx.beginPath(); ctx.moveTo(x2,y2);
    ctx.lineTo(x2-8*Math.cos(a-0.3),y2-8*Math.sin(a-0.3));
    ctx.lineTo(x2-8*Math.cos(a+0.3),y2-8*Math.sin(a+0.3));
    ctx.closePath(); ctx.fillStyle=color; ctx.fill();
  }

  function draw(){
    const pct = parseInt(document.getElementById('splitPct').value)/100;
    document.getElementById('splitOut').textContent = 'u = '+pct.toFixed(2);
    const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    const bg=css('--fig-panel');
    const faint=css('--fig-frame');
    const muted=css('--fig-ink-mute');
    const inkSoft=css('--fig-ink-soft');
    const nodeFill=css('--fig-paper');
    const blue=css('--fig-blue'), teal=css('--fig-sage'), amber=css('--fig-amber');
    const padX = isPhone ? 24 : 52;
    const rX = padX, tX = LW - padX, baseY = isPhone ? 84 : 94;
    const topBulge = isPhone ? 76 : 98;
    const botBulge = isPhone ? -36 : -44;

    ctx.clearRect(0,0,LW,LH);
    ctx.fillStyle=bg; ctx.fillRect(0,0,LW,LH);

    // axis line
    ctx.strokeStyle=faint; ctx.lineWidth=1; ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(rX-12,baseY); ctx.lineTo(tX+12,baseY); ctx.stroke();

    // time axis label
    ctx.font='italic 11px Inter,system-ui,sans-serif'; ctx.textAlign='center';
    ctx.fillStyle=muted;
    ctx.fillText(isPhone ? '← generation (t = 1 noise → t = 0 data)' : '← generation runs this way (t = 1 is noise, t = 0 is data)', LW/2, baseY + (isPhone ? 72 : 76));

    const sX = rX + pct*(tX-rX);

    // direct jump arc (grey, above)
    curvedArrow(tX-8,baseY-4,rX+8,baseY-4,topBulge,muted,1.8);

    // two-leg arcs (below axis)
    curvedArrow(tX-8,baseY+4,sX+7,baseY+4,botBulge,amber,2);
    curvedArrow(sX-7,baseY+4,rX+8,baseY+4,botBulge,teal,2);

    // nodes: r, u, t
    [{x:rX,primary:true},{x:sX,primary:false},{x:tX,primary:true}].forEach(n=>{
      ctx.beginPath(); ctx.arc(n.x,baseY,n.primary?(isPhone?7.5:8.5):(isPhone?6:7),0,Math.PI*2);
      ctx.fillStyle=n.primary?blue:nodeFill;
      ctx.strokeStyle=n.primary?blue:muted; ctx.lineWidth=1.5; ctx.fill(); ctx.stroke();
    });

    ctx.font='12px Inter,system-ui,sans-serif'; ctx.textAlign='center';
    ctx.fillStyle=blue;
    ctx.fillText('r = 0',rX,baseY+26);
    ctx.fillText('t = 1',tX,baseY+26);
    ctx.fillStyle=muted;
    ctx.fillText('u = '+pct.toFixed(2),sX,baseY+24);

    ctx.font='11.5px Inter,system-ui,sans-serif';
    ctx.fillStyle=muted;
    ctx.fillText('direct: G(zₜ, t → r)',(rX+tX)/2,baseY - (isPhone ? 46 : 58));
    ctx.fillStyle=amber;
    ctx.fillText(isPhone ? 't → u' : '1st leg: t → u',(sX+tX)/2,baseY + (isPhone ? 46 : 48));
    ctx.fillStyle=teal;
    ctx.fillText(isPhone ? 'u → r' : '2nd leg: u → r',(rX+sX)/2,baseY + (isPhone ? 46 : 48));

    ctx.fillStyle=inkSoft; ctx.font='11px Inter,system-ui,sans-serif';
    ctx.fillText(isPhone ? 'G(zₜ, t, r) = G(G(zₜ, t, u), u, r)' : 'semigroup:  G(zₜ, t, r) = G( G(zₜ, t, u), u, r )  for any u', LW/2, LH-10);
  }

  window.drawSemi = draw;

  let playTimer=null;
  const playBtn=document.getElementById('playSemi');
  const slider=document.getElementById('splitPct');
  function stopPlay(){
    if(playTimer){clearInterval(playTimer);playTimer=null;}
    playBtn.textContent='▶ play';
  }
  playBtn.addEventListener('click',()=>{
    if(playTimer){ stopPlay(); return; }
    playBtn.textContent='⏹ stop';
    let dir=1;
    playTimer=setInterval(()=>{
      let v=parseInt(slider.value)+dir*2;
      if(v>=85){v=85;dir=-1;} else if(v<=15){v=15;dir=1;}
      slider.value=v;
      draw();
    },40);
  });

  draw();
  if (document.fonts) document.fonts.ready.then(draw);
  window.matchMedia('(prefers-color-scheme:dark)').addEventListener('change', draw);
})();
</script>

<span id="training-on-pairs-of-jumps"></span>

Training enforces this by sampling triples $(r, s, t)$ with $r < s < t$ and comparing the direct jump $G_\theta(z_t, t, r)$ against the composed two-step jump:

<div class="eq">$$\mathcal{L}_\text{CTM} \;=\; \mathbb{E}\,\bigl\lVert G_\theta(z_t,\,t,\,r) \;-\; \operatorname{sg}\!\bigl(G_{\theta^-}\!\bigl(G_{\theta^-}(z_t,\,t,\,s),\;s,\;r\bigr)\bigr) \bigr\rVert^2$$</div>
<div class="eq-label">Same stop-gradient and EMA trick as consistency models. $\theta^-$ is used for both the inner and outer jump on the target side.</div>

The flexible jump function makes multi-step generation more natural than in consistency models: chain calls with progressively smaller target times, no renoising needed. At the time of publication, CTM held the best single-step FID numbers (see the results table below).

Like consistency models, CTM still trains against a self-referential target. $G_{\theta^-}$ is the network evaluated at a slightly lagged copy of itself; there is no ground-truth two-time map independent of the network, and the only supervision comes from the model agreeing with itself across different decompositions. The richer semigroup structure makes this more stable than the consistency-model case, but the self-reference remains. CTM is also complicated in practice: random triples $(r, s, t)$, two separate network evaluations on the target side, and several components to coordinate.

---

## Shortcut models

Shortcut models <sup class="cite"><a href="#ref-shortcut2024">[5]</a></sup> trade CTM's continuous triples for a discrete set of jump sizes and get a much simpler procedure in exchange. Where CTM conditions on the two absolute times $(t, s)$, a shortcut model conditions on the current noise level $t$ and a *step size* $d = t - s$, so it predicts where a jump of size $d$ from $z_t$ lands.

<div class="eq">$$v_\theta(z_t,\, t,\, d) \;\approx\; \frac{z_t - z_{t-d}}{d}$$</div>
<div class="eq-label">Predict the average displacement per unit time over a step of size $d$. At $d \to 0$ this recovers instantaneous velocity.</div>

A plain flow matching network only knows "I am at noise level $t$." A shortcut model also knows "and I want to travel a distance $d$ in one step." That extra input lets it calibrate the prediction to the jump size, so the same network can take a big step or a small one at different points during generation.

<span id="the-bootstrapping-training-procedure"></span>

The training procedure has to work around one problem: the ground-truth $z_{t-d}$ cannot be computed directly without running the full ODE. So the target is built from *smaller* steps the network can already make: two half-steps from the (stop-gradient) EMA copy are composed into a single full-step target the student matches. The picture first, then the equations.

<figure class="fig">{% include svg.html src="/img/one-step/shortcut.svg" phone="/img/one-step/shortcut-phone.svg" phone_width="380" phone_height="350" alt="Hand-drawn sketch titled &quot;two small steps teach one big one&quot;: a slow copy of the network takes two half steps from z_t through z_{t-d/2} to z_{t-d}, and the student learns to land there in one step of size d." width="720" height="300" %}</figure>

In equations, this is the semigroup property enforced discretely:

<div class="eq">$$v_\theta(z_t,\,t,\,d) \;=\; \operatorname{compose}\!\bigl(v_{\theta^-}(z_t,\,t,\,d/2),\;\; v_{\theta^-}(z_{t-d/2},\,t-d/2,\,d/2)\bigr)$$</div>
<div class="eq-label">One large step of size $d$ = two composed half-steps of size $d/2$. $\theta^-$ is the EMA copy, the same stop-gradient stabiliser that appears in consistency models.</div>

Training bootstraps upward from the smallest steps, where the half-step approximation is most accurate: one-step jumps first, then two-step, then four-step, each size built from the one below it. At inference any step count works, one for speed or many for quality.

Frans et al. draw the same construction with the actual loss notation overlaid:

<figure class="fig-paper">
<div class="fig-paper-title">From the paper · Frans et al. 2024, Fig. 3</div>
<img src="https://arxiv.org/html/2410.12557/x3.png"
     alt="Figure 3 from Frans et al. (2024). Overview of shortcut model training: at d≈0 the objective reduces to flow matching against the empirical velocity x1−x0; targets for larger d are constructed by concatenating two d/2 shortcuts, with the network conditioning on the step size d.">
<figcaption>At $d \to 0$ the loss matches the empirical flow-matching velocity $x_1 - x_0$; for larger $d$, the target composes two half-step predictions from the EMA model.</figcaption>
</figure>

Shortcut models enforce composition by directly comparing network outputs: no differentiation through the network, no JVP, just a fast per-step update. The tradeoff is that the discrete half-step approximation introduces small errors that compound across many composed steps, and like CTM and consistency models before it, the training target is still self-referential. The next two methods both reduce that self-reference. Align Your Flow gets its targets from a pretrained teacher. MeanFlow uses an exact identity whose main term can be read off the data.

---

## Align Your Flow
{: #align-your-flow-distilling-the-jump-function}

CTM and Shortcut both train the flow map $G_\theta(z_t, t, s) = z_s$ from scratch, which is what forces the curriculum schedules and EMA copies on the target side. Align Your Flow <sup class="cite"><a href="#ref-ayf2025">[8]</a></sup> avoids that by distilling the map from a pretrained diffusion teacher, whose ODE trajectories give the ground truth the from-scratch methods never had.

<figure class="fig-paper">
<div class="fig-paper-title">From the paper · Sabour et al. 2025, Fig. 2</div>
<img src="https://arxiv.org/html/2506.14603/extracted/6549324/figures/overview_fig_4.jpg"
     alt="Overview of Flow Maps from Align Your Flow (Sabour et al., 2025). Three panels show Consistency Model (s=0), Flow Map (any s,t), and Flow Matching (s→t), with their respective training objectives below.">
<figcaption>Flow maps generalise both consistency models and flow matching by connecting any two noise levels $(s, t)$ in a single step. Setting $s=0$ recovers a consistency model; letting $s \to t$ recovers standard flow matching.</figcaption>
</figure>

CTM trains the jump function so composed short jumps reproduce long ones, but it only ever checks the jumps against each other, never against a correct answer. The teacher supplies that answer, since the student's jumps are trained to follow its ODE trajectories.

The paper also proves consistency models eventually get *worse* with more steps. **Theorem 3.1**: for an isotropic Gaussian, there exist consistency models arbitrarily close to optimal in $L_2$ for which adding sampling steps beyond some $N$ *increases* the Wasserstein-2 distance to the true distribution.[^ayf-thm] Fig. 5 of the paper shows it empirically: multi-step CM sampling peaks around 2 steps, then degrades. The mechanism is renoising. CMs jump to clean and reinject Gaussian noise to get back onto the trajectory, and over many steps that noise drifts off the teacher's PF-ODE, so errors compound.

[^ayf-thm]: The theorem says that for any $\delta > 0$, there exists a consistency model $f$ with $\mathbb{E}\lVert f(z_t,t) - f^{\ast}(z_t,t)\rVert_2^2 < \delta$ uniformly in $t$, *and* some $N$ beyond which extra sampling steps make the generated distribution worse in $W_2$. It says nothing about every imperfect CM, only that there are arbitrarily-close-to-optimal ones with this pathology, so the problem is not just poor training. The proof assumes Gaussian data; whether it extends beyond that is open.

Flow maps avoid this because they step directly between noise levels and never renoise. The paper does not prove they always improve, but in its experiments they keep getting better with more steps.

<span id="eulerian-and-lagrangian-distillation-losses"></span>

The student enforces consistency against the teacher with two losses, borrowing the fluid-dynamics distinction between Eulerian (fixed observer, watch the field go by) and Lagrangian (move along with the particle) frames. They differ in *which time variable they perturb*.

<div class="post-table-wrap">
<table class="post-table post-table--stack">
<thead>
<tr>
  <th>Objective</th>
  <th>What's varied</th>
  <th>Why it works</th>
  <th>Empirical role</th>
</tr>
</thead>
<tbody>
<tr>
  <td class="label">EMD <span class="muted" style="font-weight:400;">(Eulerian Map Distillation)</span></td>
  <td data-label="What's varied">Endpoint $s$ fixed, perturb starting time <span style="white-space:nowrap;">$t$;</span> check that $G_\theta(z_t, t, s)$ is invariant as $t$ moves along the teacher trajectory.</td>
  <td data-label="Why it works">Generalises the continuous-time consistency and flow matching losses as the two limits of <span style="white-space:nowrap;">$s$;</span> the structurally natural object to optimise.</td>
  <td class="label" data-label="Role">Primary loss in all main results.</td>
</tr>
<tr>
  <td class="label">LMD <span class="muted" style="font-weight:400;">(Lagrangian Map Distillation)</span></td>
  <td data-label="What's varied">Starting point $t$ fixed, perturb endpoint $s$; check that $G_\theta(z_t, t, s)$ moves correctly as $s$ slides along the trajectory it predicts.</td>
  <td data-label="Why it works">Uses the teacher's instantaneous velocity at the predicted point, so it stays faithful to the flow geometry the teacher defines.</td>
  <td class="label" data-label="Role">Used as a stabiliser; on its own produces over-smoothed samples on real images, per the paper's ablations.</td>
</tr>
</tbody>
</table>
</div>

To replace [classifier-free guidance](https://arxiv.org/abs/2207.12598) during distillation, AYF uses [autoguidance](https://arxiv.org/abs/2406.02507): the teacher is mixed with a weaker checkpoint of itself, $v_\phi^{\text{guided}} = \lambda v_\phi + (1 - \lambda) v_\phi^{\text{weak}}$ with $\lambda$ sampled uniformly from $[1, 3]$. Since $\lambda > 1$, this extrapolates past the teacher, away from what the weaker checkpoint would have predicted, without CFG's overshooting failure mode.

Empirically, a small AYF student beats much larger distillation baselines at fewer network function evaluations (NFEs). The efficiency comes from the teacher anchor: unlike CTM, the student does not spend capacity reconciling self-generated targets at high noise levels, where those targets are least reliable. Full numbers are in the table at the end.

---

## MeanFlow
{: #meanflow-ground-truth-for-the-jump-function}

MeanFlow <sup class="cite"><a href="#ref-meanflow2025">[6]</a></sup> has the network predict the **average velocity**, and finds a way to train it from data with no pretrained teacher.

<span id="average-velocity-a-ground-truth-two-time-quantity"></span>

"Average velocity" here means what it meant in physics class: total displacement divided by elapsed time. Go from $z_t$ to $z_r$ over an interval of length $t - r$, and the average velocity is the displacement divided by that interval:

<div class="eq">$$\bar{u}(z_t,\, r,\, t) \;=\; \frac{z_t - z_r}{t - r}$$</div>
<div class="eq-label">$z_r$ is the point reached by following the PF-ODE from $z_t$ back to time $r$. ($r$ here plays the same role as the target time $s$ did for CTM and AYF; I keep the MeanFlow paper's letter.)</div>

With the average velocity in hand, one-step generation is a single subtraction. Start at pure noise, subtract the average velocity over the full interval, and you land on the clean image:

<div class="eq">$$x_0 \;=\; z_1 \;-\; \bar{u}_\theta(z_1,\, 0,\, 1)$$</div>
<div class="eq-label">One network call.</div>

The hard part is getting a target for $\bar u$. It is tempting to use the straight line between a training pair. On that line $z_t - z_r = (t - r)(x_1 - x_0)$, so the average velocity would be $x_1 - x_0$ over any interval. But that only holds for one pair at a time. The network sees $z_t$, and many pairs pass through the same $z_t$, which is the same reason the marginal field was curved in the flow matching section. If we trained a one-step network on $x_1 - x_0$, it would learn the average over all those pairs, and from pure noise it would output a blurry mean of the dataset.

The $\bar u$ we want follows the curved PF-ODE path, so $z_r$ has to be a point on that path. Finding it means running the ODE, the slow integration we set out to avoid.

### The MeanFlow identity

MeanFlow's way around this is to rewrite the average velocity so it never mentions $z_r$. The end result, below, expresses $\bar u$ using only the instantaneous velocity at $z_t$ and a derivative of the network's own output, both available without integrating anything. Start from the definition, written as an integral:

<div class="eq">$$(t - r)\cdot \bar{u}(z_t,\, r,\, t) \;=\; \int_r^t v(z_\tau,\, \tau)\, d\tau$$</div>
<div class="eq-label">Average velocity × time = total displacement = integral of instantaneous velocity. Think: distance = speed × time.</div>

Now differentiate both sides with respect to $t$. The right side uses the fundamental theorem of calculus; the left side uses the product rule:

<div class="eq">$$\bar{u}(z_t,\, r,\, t) \;=\; v(z_t,\, t) \;-\; (t - r)\cdot \frac{d\bar{u}}{dt}$$</div>
<div class="eq-label">The MeanFlow identity. $v(z_t, t)$ is the instantaneous velocity of the marginal field. $d\bar{u}/dt$ is the total time derivative of the network output.</div>

This gives a target for $\bar{u}$ with no integrals and no ODE simulation. The first term, $v(z_t, t)$, is the velocity flow matching learns, and as in flow matching, training can use $x_1 - x_0$ in its place because the two agree on average. The second, $d\bar{u}/dt$, is the network differentiating its own output, so the target is part data supervision and part self-reference. The identity is exact, but that self-referential half is what has to be stabilised, and it is where the training difficulty comes from.

<span id="computing-dbarudt-the-jacobian-vector-product"></span>

The term $d\bar{u}/dt$ is a total derivative: how the network output changes as $t$ increases, through both the explicit dependence on $t$ and the implicit dependence through $z_t$, which itself moves along the flow. Expanding it by the chain rule gives a velocity-weighted spatial derivative plus an explicit time derivative,[^mf-chain] and the first part is a Jacobian-vector product (JVP): the Jacobian of the network output with respect to $z$, dotted with the velocity $v(z_t, t)$. Forward-mode autodiff computes the whole thing in a single modified forward pass (`torch.func.jvp` in PyTorch, `jax.jvp` in JAX), so the overhead is a fraction of one forward pass rather than the full second pass a teacher network would cost.

[^mf-chain]: Written out, $\frac{d\bar{u}}{dt} = \frac{\partial \bar{u}}{\partial z}\cdot v(z_t, t) + \frac{\partial \bar{u}}{\partial t}$. In practice the two terms are not computed separately: forward-mode autodiff evaluates the whole total derivative in one pass by pushing the tangent $(v, 1)$ through the network, which is exactly what `jvp` does.

The full training loss applies stop-gradient to the entire target to avoid second-order gradients:

<div class="eq">$$\mathcal{L}_\text{MF} \;=\; \mathbb{E}\,\bigl\lVert \bar{u}_\theta(z_t,\,r,\,t) \;-\; \operatorname{sg}\!\Bigl[v_\text{FM}(z_t,t) \;-\; (t-r)\cdot\tfrac{d\bar{u}_\theta}{dt}\Bigr] \bigr\rVert^2$$</div>
<div class="eq-label">Stop-gradient prevents gradients from flowing through the target. $v_\text{FM} = x_1 - x_0$ is the flow matching target, and it is also the velocity used inside $d\bar{u}_\theta/dt$.</div>

### Training difficulties
{: #why-this-loss-is-hard-to-train}

α-Flow <sup class="cite"><a href="#ref-alphaflow2025">[7]</a></sup> takes apart the MeanFlow loss and shows that an exact identity does not guarantee stable optimisation: the loss splits into two components, TFM and TC, that fight each other early in training.

When $r = t$, the interval collapses to a single point. The average velocity over a zero-length interval is just the instantaneous velocity, so the MeanFlow identity reduces to $\bar{u} = v$ and the loss becomes ordinary flow matching. MeanFlow spends a large fraction of training in exactly this degenerate case, around three-quarters of samples in the paper's main configuration. The reason shows up once the loss is split in two:

<div class="eq">$$\mathcal{L}_\text{MF} \;=\; \mathcal{L}_\text{TFM} \;+\; \mathcal{L}_\text{TC}$$</div>
<div class="eq-label">TFM = trajectory flow matching (data-supervised). TC = trajectory consistency (JVP-based).</div>

**TFM** is the flow matching component. It pushes the network to predict the instantaneous velocity field, supervised directly by data and stable to optimise. The large-fraction $r=t$ sampling ensures TFM dominates early training.

**TC** is the consistency component. It uses the JVP to keep predictions composing correctly across intervals, which is what gives MeanFlow its structure beyond plain flow matching. The JVP is also the source of the instability.

The TC gradient runs the Jacobian of the network output with respect to $z_t$ against the velocity vector. At high $t$ (near pure noise) the input carries almost no semantic signal, and early in training the weights are unstructured, so that Jacobian is essentially random: large in magnitude, arbitrary in direction. Multiplying a random matrix by the velocity vector gives a JVP that points nowhere useful.

So at high $t$ the TC gradients are large, random vectors that actively conflict with the TFM gradients. α-Flow documents this conflict and uses it to motivate a curriculum: a parameter $\lambda \in [0,1]$ interpolates between pure TFM ($\lambda=0$, just flow matching, completely stable) and full MeanFlow ($\lambda=1$). Training starts at $\lambda=0$ and increases as the velocity field converges, by which time the Jacobian at high $t$ begins to encode which direction the trajectory is heading, and the JVP carries real signal.

It's the same coarse-to-fine principle as the discretisation curriculum in consistency models, applied to a continuous parameter instead of a step count.

---

## Method comparison
{: #where-this-leaves-us}

Here are all of them in one table.

<div class="post-table-wrap">
<table class="post-table post-table--stack">
<thead>
<tr>
  <th>Method</th>
  <th>Composition</th>
  <th>Training target</th>
  <th>Inference</th>
  <th>Per-step cost</th>
</tr>
</thead>
<tbody>
<tr>
  <td class="label">Flow matching</td>
  <td class="muted" data-label="Composition">none</td>
  <td data-label="Target">data-supervised</td>
  <td class="muted" data-label="Inference">multi-step</td>
  <td data-label="Cost">regression</td>
</tr>
<tr>
  <td class="label">Consistency models</td>
  <td data-label="Composition">jump to $x_0$</td>
  <td class="muted" data-label="Target">self-referential (EMA)</td>
  <td data-label="Inference">one-step</td>
  <td data-label="Cost">regression</td>
</tr>
<tr>
  <td class="label">CTM / Shortcut</td>
  <td data-label="Composition">any-pair / discrete sizes</td>
  <td class="muted" data-label="Target">self-referential (EMA)</td>
  <td data-label="Inference">one- or few-step</td>
  <td data-label="Cost">regression</td>
</tr>
<tr>
  <td class="label">Align Your Flow</td>
  <td data-label="Composition">any-pair via distillation</td>
  <td data-label="Target">teacher-anchored</td>
  <td data-label="Inference">one- or few-step</td>
  <td data-label="Cost">regression + teacher</td>
</tr>
<tr>
  <td class="label">MeanFlow</td>
  <td data-label="Composition">continuous (semigroup identity)</td>
  <td data-label="Target">data-supervised + self-referential mix</td>
  <td data-label="Inference">one-step</td>
  <td data-label="Cost">regression + JVP</td>
</tr>
</tbody>
</table>
<p class="post-table-note">MeanFlow trains from data with an exact identity and samples in one step; it pays with the JVP and the training conflict from the previous section.</p>
</div>

A local velocity is cheap to measure; the whole jump is not, and nothing measures it directly. So the network learns against a lagged copy of itself, which only works once the data-supervised part has converged, hence the curricula. The exception is having a good pretrained model to distil from, which replaces the lagged copy with a real target.

The benchmark numbers have largely caught up to multi-step diffusion. CIFAR-10 at 1 NFE is effectively saturated, and on ImageNet the teacher-anchored models pull ahead: AYF at 2 NFE reaches the best FID listed, and a 280M-parameter AYF-S beats the 1.5B-parameter sCD-XXL on IN-512.

<div class="post-table-wrap">
<table class="post-table post-table--bench">
<thead>
<tr>
  <th>Method</th>
  <th class="center">NFE</th>
  <th class="center">Benchmark</th>
  <th class="center">FID ↓</th>
  <th>Training</th>
</tr>
</thead>
<tbody>
<tr>
  <td>Consistency Models&nbsp;<sup class="cite"><a href="#ref-song2023">[2]</a></sup></td>
  <td class="center">1</td>
  <td class="center">CIFAR-10</td>
  <td class="center">3.55</td>
  <td class="muted">distillation / from scratch</td>
</tr>
<tr>
  <td>iCT <sup class="cite"><a href="#ref-ict2023">[3]</a></sup></td>
  <td class="center">1</td>
  <td class="center">CIFAR-10 / IN-64</td>
  <td class="center">2.51 / 3.25</td>
  <td class="muted">from scratch</td>
</tr>
<tr>
  <td>CTM <sup class="cite"><a href="#ref-ctm2024">[4]</a></sup></td>
  <td class="center">1</td>
  <td class="center">CIFAR-10 / IN-64</td>
  <td class="center">1.73 / 1.92</td>
  <td class="muted">distillation + adversarial</td>
</tr>
<tr>
  <td>MeanFlow <sup class="cite"><a href="#ref-meanflow2025">[6]</a></sup></td>
  <td class="center">1</td>
  <td class="center">IN-256</td>
  <td class="center">3.43</td>
  <td class="muted">from scratch</td>
</tr>
<tr>
  <td>α-Flow <sup class="cite"><a href="#ref-alphaflow2025">[7]</a></sup></td>
  <td class="center">1&nbsp;/&nbsp;2</td>
  <td class="center">IN-256</td>
  <td class="center">2.58 / 2.15</td>
  <td class="muted">from scratch (DiT)</td>
</tr>
<tr>
  <td rowspan="3">Align Your Flow <sup class="cite"><a href="#ref-ayf2025">[8]</a></sup></td>
  <td class="center">1</td>
  <td class="center">IN-64</td>
  <td class="center">2.98</td>
  <td class="muted" rowspan="3">distillation (EMD) + optional adversarial</td>
</tr>
<tr>
  <td class="center">2</td>
  <td class="center">IN-64</td>
  <td class="center good">1.25</td>
</tr>
<tr>
  <td class="center">4</td>
  <td class="center">IN-512 (280M)</td>
  <td class="center good">1.70 <span style="font-weight:400;color:var(--text-muted);font-size:11px;">0.24s</span></td>
</tr>
</tbody>
</table>
<p class="post-table-note">IN = ImageNet. NFE = network function evaluations. AYF-S at 4 NFE (FID 1.70, 0.24s) outperforms sCD-XXL at 2 NFE (FID 1.88, 0.50s) using 5× fewer parameters.</p>
</div>

This is one branch of the one-step literature. [Flow rectification](https://arxiv.org/abs/2209.03003), [distribution matching distillation](https://arxiv.org/abs/2311.18828) and [adversarial distillation](https://arxiv.org/abs/2311.17042) currently dominate at SDXL-scale text-to-image, and I don't cover them here.

A few things feel unresolved to me. Guidance is the obvious one. CFG is what makes large-scale conditional diffusion deployable, and it does not carry over to one step for free. MeanFlow builds guidance into its training target, which keeps sampling at one step but fixes the guidance scale during training. AYF uses autoguidance, which needs a second trained model and only works in distillation. The architectures are also borrowed: every model here is a diffusion U-Net or DiT being repurposed, with the skip/output split from EDM and the two-time conditioning bolted on as an extra input embedding. I haven't seen anyone ask what a network designed for the one-step objective from scratch would look like. The benchmarks here are all ImageNet at 64, 256, and 512. A real one-step video model doesn't exist yet.

My guess is the next jump is either an architecture redesign that bakes in the boundary and composition constraints, or a clean way to do guidance at one step.

What I like is that the few-step methods all answer one question: how do you make a long jump land where its shorter jumps do, without an integrator? The curricula, EMA copies and JVPs are different ways of paying for that.

---

**References**

<ol class="ref-list">
<li id="ref-lipman2022">Lipman et al., <a href="https://arxiv.org/abs/2210.02747">Flow Matching for Generative Modeling</a>, 2022.</li>
<li id="ref-song2023">Song et al., <a href="https://arxiv.org/abs/2303.01469">Consistency Models</a>, 2023.</li>
<li id="ref-ict2023">Song &amp; Dhariwal, <a href="https://arxiv.org/abs/2310.14189">Improved Techniques for Training Consistency Models</a>, 2023.</li>
<li id="ref-ctm2024">Kim et al., <a href="https://arxiv.org/abs/2310.02279">Consistency Trajectory Models: Learning Probability Flow ODE Trajectory of Diffusion</a>, ICLR 2024.</li>
<li id="ref-shortcut2024">Frans et al., <a href="https://arxiv.org/abs/2410.12557">One Step Diffusion via Shortcut Models</a>, ICLR 2025.</li>
<li id="ref-meanflow2025">Geng et al., <a href="https://arxiv.org/abs/2505.13447">Mean Flows for One-step Generative Modeling</a>, 2025.</li>
<li id="ref-alphaflow2025">Zhang et al., <a href="https://arxiv.org/abs/2510.20771">AlphaFlow: Understanding and Improving MeanFlow Models</a>, 2025.</li>
<li id="ref-ayf2025">Sabour et al., <a href="https://arxiv.org/abs/2506.14603">Align Your Flow: Scaling Continuous-Time Flow Map Distillation</a>, 2025.</li>
<li id="ref-sct2024">Lu &amp; Song, <a href="https://arxiv.org/abs/2410.11081">Simplifying, Stabilizing &amp; Scaling Continuous-Time Consistency Models</a>, 2024.</li>
<li id="ref-karras2022">Karras et al., <a href="https://arxiv.org/abs/2206.00364">Elucidating the Design Space of Diffusion-Based Generative Models</a>, NeurIPS 2022.</li>
<li id="ref-songsde2021">Song et al., <a href="https://arxiv.org/abs/2011.13456">Score-Based Generative Modeling through Stochastic Differential Equations</a>, ICLR 2021.</li>
</ol>
