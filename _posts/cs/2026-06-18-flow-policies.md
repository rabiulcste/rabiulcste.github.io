---
title: "Flow policies"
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

Generative control flow polices are promising as they learn expresssive policy class. A flow policy is typically parameterize as a denoising where from noise to denoisee the policy output. It helps to learn multimodal distribution than Gaussian policies.

## Diffusion policies
Diffusion policies is the first exameple of genrative control policies for imitation learning.

