---
title: "Rating Prediction"
type: concept
tags: [recommendation, machine-learning]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

Rating prediction is a core recommendation task that models user preferences by predicting their ratings on items. Given a user u with historical interactions H_u and item metadata M_i, the goal is to predict y* = argmax_k P(y_u,i = k | H_u, M_i).

## Reasoning-Enhanced Rating Prediction

In the LLM-based approach, the model receives interaction history and item metadata as input, performs an explicit reasoning process (extracting user preferences, summarizing item features, evaluating compatibility), then produces the rating prediction: r*, y* = LLM(x_u,i) = LLM(H_u, M_i).

## Evaluation Metrics

- **MAE (Mean Absolute Error)**: Average of absolute errors between predicted and true values
- **RMSE (Root Mean Square Error)**: Square root of average squared errors; more sensitive to large errors

## Connections

- [[RecZero]] — achieves state-of-the-art rating prediction through RL-trained reasoning
- [[RecommendationSystems]] — rating prediction is a fundamental task in recommender systems
- [[KnowledgeDistillation]] — earlier methods used distillation for rating prediction
