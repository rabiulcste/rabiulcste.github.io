---
title: "A Self-Supervised Free Lunch for Flow Map Training"
description: "Flow-map training already computes a teacher on a cleaner view. Reusing it as a self-supervised target speeds up training 2 to 3 times at under 2% extra cost, but a same-input alignment does as well at one step."
author: "Rabiul Awal"
layout: post
date: 2026-12-01
mathjax: true
catalog: true
category:
    - 'cs'
tag: [flow-matching, one-step-generation, representation-learning]
---

Generative models train faster when their internal features are good. [REPA](https://arxiv.org/abs/2410.06940)
uses this directly: it aligns the early features of a diffusion model with those of DINOv2, a
pretrained self-supervised encoder, and reports training more than 17 times faster. But it borrows
those features, and the generator never learns them itself.

Flow maps, which generate an image in one or a few jumps, are trained by a form of self-distillation:
the model's EMA copy, evaluated at a cleaner view of the image, builds the target for the jump from a
noisier view. So the training step already computes a teacher at a cleaner view. iFeCo reuses it in
feature space: a small predictor maps the student's early features at the noisier view to the
teacher's deep features at the cleaner view. It needs no extra forward pass and adds at most 1.7% to a
training step. The [project page](/ifeco-flow-maps/) shows how each family (Shortcut, MeanFlow, LSD)
provides this teacher for free.

## What worked

Against the vanilla model, iFeCo trains faster and ends better. On ImageNet 256 it reaches the
vanilla model's final 1-step FID 2.9 times sooner on Shortcut B/2, 3.1 times sooner on Shortcut XL/2
and 2.1 times sooner on LSD B/2. MeanFlow gains less, though applying the loss to every row brings
MeanFlow B/2 to 5.37 against 6.12 at 1.2M steps. The early blocks also become far more linearly
separable: probe accuracy at block 2 rises by 11 to 17 points, with no encoder. The curves and probe
plots are on the [project page](/ifeco-flow-maps/).

## What surprised me

I built iFeCo around the cleaner view: the composition rule hands every image a noisier and a cleaner
version of itself, like the two views in BYOL. [LayerSync](https://arxiv.org/abs/2510.12581) has no
second view. It aligns a weaker block with a deeper block of the same forward pass, on the same input.
If the view mattered, iFeCo should win clearly.

| 1-step FID | Vanilla | LayerSync | iFeCo |
|---|---|---|---|
| Shortcut B/2, 1.2M | 36.95 | 31.92 | **28.03** |
| Shortcut XL/2, 700k | 20.87 | **13.45** | 14.52 |
| LSD B/2, 900k | 13.80 | **10.37** | 11.02 |

It doesn't. iFeCo wins on Shortcut B/2, but LayerSync matches or beats it at one step elsewhere,
although iFeCo stays ahead with 4 sampling steps on LSD and MeanFlow. An ablation of my own agrees:
on MeanFlow, a teacher that reads the student's own input did as well as the cleaner-view one. So my
best reading is that the gain comes mostly from asking early blocks to predict the model's own deeper
features. The cleaner view is a free source of that target, not a necessary one. Each model was
trained once, so gaps under 1 FID show direction, not size.

The takeaway still stands: flow maps can learn useful features on their own, almost for free, and
drop the pretrained encoder from the recipe. What I could not show is that the composition rule is
the reason.
