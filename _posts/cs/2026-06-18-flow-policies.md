---
title: "Flow policies"
published: false   # draft, not ready to share
description: "A short note on flow policies for robot learning: they turn noise into actions by denoising, so they can learn multimodal action distributions that Gaussian policies cannot."
author: "Rabiul Awal"
layout: post
date: 2026-06-18
mathjax: true
catalog: true
category:
    - 'cs'
tag: [robot-learning, flow-matching, reinforcement-learning]
---

Flow policies are promising for generative control because they can learn an expressive policy class. A flow policy is typically parameterized as a denoising process that goes from noise to an action. This helps it learn multimodal distributions that Gaussian policies cannot.

## Diffusion policies
Diffusion policies are the first example of generative control policies for imitation learning.

