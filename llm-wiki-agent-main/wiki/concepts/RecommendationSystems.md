---
title: "Recommendation Systems"
type: concept
tags: [machine-learning, personalization, e-commerce]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

Recommender systems learn user preferences from historical user-item interactions (ratings, clicks, purchases) to predict and suggest items users are likely to enjoy. Traditional approaches include collaborative filtering (CF) and review-based methods. Recent advances leverage LLMs for reasoning-enhanced recommendation.

## Approaches Mentioned in Wiki

- **Collaborative Filtering**: Matrix factorization (MF) learns latent representations of users and items
- **Review-based**: DeepCoNN (CNN joint modeling), NARRE (attention on reviews), DAML (dual attention mutual learning)
- **LLM-based**: Rec-SAVER (distillation), EXP3RT and Reason4Rec (multi-step decomposition), [[RecZero]] (pure RL)

## Connections

- [[RecZero]] — proposes an RL paradigm for reasoning-enhanced recommendation
- [[RatingPrediction]] — a core recommendation task
- [[KnowledgeDistillation]] — used in earlier LLM-based recommendation methods
- [[Alibaba]] — operates large-scale recommendation systems
