// Frontier replay viewer (real 50k-step ManifoldMaze-8D traces).
(function () {
  const root = document.getElementById("hsp-hero");
  if (!root) return;

  const cvL = document.getElementById("hsp-cv-pas");
  const cvR = document.getElementById("hsp-cv-hsp");
  const stL = document.getElementById("hsp-st-pas");
  const stR = document.getElementById("hsp-st-hsp");
  const stepEl = document.getElementById("hsp-step");
  const scrub = document.getElementById("hsp-scrub");
  const btn = document.getElementById("hsp-toggle");
  const ctxL = cvL.getContext("2d");
  const ctxR = cvR.getContext("2d");

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const darkMQ = window.matchMedia("(prefers-color-scheme: dark)");

  let data = null;
  let playing = !reduce;
  let progress = 1.0; // open on the 50k breakthrough (47% vs 85%), hold briefly, then loop 0 -> 50k
  let holdTimer = 0.0;
  let lastTs = null;
  let pulsePhase = 0.0;
  let visible = true;

  const PROG_SEC = 8.5;
  const HOLD_SEC = 2.6;

  function theme() {
    const cs = getComputedStyle(document.documentElement);
    const dark = darkMQ.matches;
    const get = (k, fb) => (cs.getPropertyValue(k) || "").trim() || fb;
    return {
      dark,
      well: get("--well", dark ? "#161618" : "#f0f0ed"),
      wall: dark ? "#2a2a2f" : "#d6d5d0",
      pasPt: dark ? "rgba(154,154,160,0.34)" : "rgba(94,93,90,0.28)",
      pasLine: dark ? "rgba(180,180,186,0.75)" : "rgba(71,85,105,0.75)",
      pasLineOld: dark ? "rgba(154,154,160,0.20)" : "rgba(94,93,90,0.20)",
      hspPt: dark ? "rgba(96,165,250,0.36)" : "rgba(37,99,235,0.26)",
      hspLine: dark ? "#60a5fa" : "#1d4ed8",
      hspLineOld: dark ? "rgba(96,165,250,0.22)" : "rgba(29,78,216,0.20)",
      amber: get("--mc-amber", dark ? "#fbbf24" : "#aa4f09"),
      amberGlow: dark ? "rgba(251,191,36,0.24)" : "rgba(217,119,6,0.18)",
      amberDot: dark ? "rgba(251,191,36,0.55)" : "rgba(217,119,6,0.48)",
      teal: get("--mc-teal", dark ? "#2dd4bf" : "#0f766e"),
      ink: get("--text", dark ? "#ececec" : "#141413"),
      muted: get("--text-muted", dark ? "#9a9aa0" : "#5e5d5a"),
      card: dark ? "#0d0d0d" : "#f8f8f6",
    };
  }

  function sizeCanvas(cv) {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const w = Math.max(200, Math.round(cv.clientWidth));
    const h = w;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    return { w, h, dpr };
  }

  function interpScore(tr, tStep) {
    const ts = tr.ck_t, zs = tr.ck_z;
    if (tStep <= ts[0]) return zs[0];
    if (tStep >= ts[ts.length - 1]) return zs[zs.length - 1];
    for (let i = 0; i < ts.length - 1; i++) {
      if (tStep <= ts[i + 1]) {
        const a = (tStep - ts[i]) / Math.max(1, ts[i + 1] - ts[i]);
        return zs[i] * (1 - a) + zs[i + 1] * a;
      }
    }
    return zs[zs.length - 1];
  }

  function drawPanel(cv, ctx, tr, isHsp, tStep, th) {
    const { w, h, dpr } = sizeCanvas(cv);
    ctx.save();
    ctx.scale(dpr, dpr);

    // Map maze [-1, 1] -> canvas [pad, w-pad]
    const pad = 6;
    const span = w - 2 * pad;
    const mx = (x) => pad + ((x + 1) * 0.5) * span;
    const my = (y) => pad + ((1 - y) * 0.5) * span;

    // 1. Clean native well background
    ctx.fillStyle = th.well;
    ctx.fillRect(0, 0, w, h);

    // 2. Chronological replay buffer point cloud up to tStep
    const pts = tr.pts;
    ctx.fillStyle = isHsp ? th.hspPt : th.pasPt;
    const rPt = Math.max(1.6, w * 0.0052);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (p[2] > tStep) break;
      ctx.beginPath();
      ctx.arc(mx(p[0]), my(p[1]), rPt, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Maze walls (clean warm neutral blocks)
    ctx.fillStyle = th.wall;
    for (const [x0, y0, x1, y1] of data.walls) {
      const rx = x0 <= -0.99 ? 0 : mx(x0), ry = my(y1);   // walls on the maze border run to the panel edge
      const rw = (x1 >= 0.99 ? w : mx(x1)) - rx, rh = my(y0) - ry;
      ctx.fillRect(rx, ry, rw, rh);
    }

    // 4. Recent rollout episodes up to tStep
    const eps = tr.eps;
    let cur = -1;
    for (let i = 0; i < eps.length; i++) {
      if (eps[i].t <= tStep) cur = i;
      else break;
    }

    // Draw trailing 2 previous rollouts subtly, then active rollout sharply
    for (let k = 2; k >= 0; k--) {
      const ei = cur - k;
      if (ei < 0) continue;
      const path = eps[ei].p;
      if (path.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(mx(path[0][0]), my(path[0][1]));
      for (let j = 1; j < path.length; j++) {
        ctx.lineTo(mx(path[j][0]), my(path[j][1]));
      }
      ctx.strokeStyle = k === 0 ? (isHsp ? th.hspLine : th.pasLine) : (isHsp ? th.hspLineOld : th.pasLineOld);
      ctx.lineWidth = k === 0 ? (isHsp ? 2.1 : 1.7) : 1.1;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();

      // Hindsight stepping-stone subgoals along active HSP rollout
      if (isHsp && k === 0 && path.length > 5) {
        const step = Math.max(2, Math.floor(path.length / 5));
        for (let j = 2; j < path.length - 1; j += step) {
          ctx.beginPath();
          ctx.arc(mx(path[j][0]), my(path[j][1]), 2.8, 0, Math.PI * 2);
          ctx.fillStyle = th.card;
          ctx.fill();
          ctx.strokeStyle = th.hspLine;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      }
    }

    // 5. Target markers: dashed target on passive, glowing frontier wave g* on HSP
    if (cur >= 0) {
      if (!isHsp) {
        const g = eps[cur].g;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.arc(mx(g[0]), my(g[1]), 6.5, 0, Math.PI * 2);
        ctx.strokeStyle = th.pasLine;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      } else {
        // Recent frontier targets trail
        const lo = Math.max(0, cur - 10);
        let lastOn = null;
        for (let i = lo; i <= cur; i++) {
          if (!eps[i].on) continue;
          const g = eps[i].g;
          lastOn = g;
          if (i < cur) {
            ctx.beginPath();
            ctx.arc(mx(g[0]), my(g[1]), 3.4, 0, Math.PI * 2);
            ctx.fillStyle = th.amberGlow;
            ctx.fill();
            ctx.strokeStyle = th.amberDot;
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
        }
        if (lastOn) {
          const gx = mx(lastOn[0]), gy = my(lastOn[1]);
          const pulse = 1 + 0.25 * Math.sin(pulsePhase);
          ctx.beginPath();
          ctx.arc(gx, gy, 10.5 * pulse, 0, Math.PI * 2);
          ctx.fillStyle = th.amberGlow;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = th.card;
          ctx.fill();
          ctx.strokeStyle = th.amber;
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      }
    }

    // 6. Start state s0
    const sx = mx(data.s0[0]), sy = my(data.s0[1]);
    ctx.beginPath();
    ctx.arc(sx, sy, 5.0, 0, Math.PI * 2);
    ctx.fillStyle = th.teal;
    ctx.fill();
    ctx.strokeStyle = th.card;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.font = '600 13px "Inter", -apple-system, sans-serif';
    ctx.strokeStyle = th.well;   // halo, so the label stays readable over the dots
    ctx.lineWidth = 4;
    ctx.lineJoin = "round";
    ctx.fillStyle = th.teal;
    ctx.textBaseline = "middle";
    ctx.strokeText("start", sx + 10, sy);
    ctx.fillText("start", sx + 10, sy);

    ctx.restore();
  }

  function render() {
    if (!data) return;
    const th = theme();
    const u = Math.max(0, Math.min(1, progress));
    const tStep = Math.round(1200 + (50000 - 1200) * (0.28 * u + 0.72 * Math.pow(u, 1.12)));
    drawPanel(cvL, ctxL, data.pas, false, tStep, th);
    drawPanel(cvR, ctxR, data.hsp, true, tStep, th);

    const zL = Math.round(interpScore(data.pas, tStep) * 100);
    const zR = Math.round(interpScore(data.hsp, tStep) * 100);
    stL.textContent = zL + "%";
    stR.textContent = zR + "%";
    stepEl.textContent = Math.round(tStep / 1000) + "k of 50k steps";
    scrub.value = String(Math.round(u * 1000));
    scrub.style.setProperty("--p", (u * 100).toFixed(1) + "%");
    scrub.setAttribute("aria-valuetext", stepEl.textContent);
  }

  function tick(ts) {
    if (lastTs !== null && playing && visible) {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      pulsePhase += dt * 4.2;
      if (progress < 1.0) {
        progress = Math.min(1.0, progress + dt / PROG_SEC);
      } else {
        holdTimer += dt;
        if (holdTimer >= HOLD_SEC) {
          holdTimer = 0.0;
          progress = 0.0;
        }
      }
      render();
    }
    lastTs = ts;
    requestAnimationFrame(tick);
  }

  scrub.addEventListener("input", () => {
    progress = Number(scrub.value) / 1000;
    holdTimer = 0;
    playing = false;
    btn.textContent = "Play";
    render();
  });

  btn.addEventListener("click", () => {
    playing = !playing;
    if (playing && progress >= 1.0) { progress = 0.0; holdTimer = 0.0; }
    btn.textContent = playing ? "Pause" : "Play";
  });

  darkMQ.addEventListener("change", render);
  window.addEventListener("resize", render);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; }, { threshold: 0.05 }).observe(root);
  }

  fetch("frontier-trace.json")
    .then((r) => r.json())
    .then((d) => {
      data = d;
      btn.textContent = playing ? "Pause" : "Play";
      render();
      requestAnimationFrame(tick);
    });

  // Lazy-load and auto-play trained policy rollout tiles as they scroll into view.
  const vids = document.querySelectorAll("video[data-src]");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (vids.length) {
    const startVid = (v) => {
      if (!v.src) {
        v.src = v.dataset.src;
        if (still) v.preload = "auto";   // show the first frame, without motion
        else v.play().catch(() => {});
      }
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => {
        es.forEach((e) => {
          if (e.isIntersecting) { startVid(e.target); io.unobserve(e.target); }
        });
      }, { rootMargin: "200px" });
      vids.forEach((v) => io.observe(v));
    } else {
      vids.forEach(startVid);
    }
  }
})();
