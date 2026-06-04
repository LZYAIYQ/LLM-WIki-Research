---
title: "Think before Recommendation: Autonomous Reasoning-enhanced Recommender"
type: source
tags: [recommendation, reinforcement-learning, llm, reasoning, NeurIPS-2025]
date: 2025-10-29
source_file: raw/2510.23077v1.pdf
---

## Summary

RecZero proposes a reinforcement learning (RL) paradigm for LLM-based recommendation systems, replacing the traditional multi-model distillation approach. It trains a single LLM via pure RL (using GRPO) to autonomously develop reasoning capabilities for rating prediction. A hybrid variant, RecOne, combines supervised fine-tuning cold-start with RL refinement. Both methods significantly outperform existing baselines on Amazon-book, Amazon-music, Yelp, and IMDb benchmarks.

## Key Claims

- Existing distillation-based reasoning-enhanced recommenders suffer from three limitations: (1) teacher models lack domain-specific recommendation knowledge, (2) supervision is costly and static, (3) reasoning ability transfer is superficial
- Pure RL can train a single LLM to develop autonomous reasoning for recommendations without teacher models
- The "Think-before-Recommendation" prompt decomposes rating prediction into: user interest extraction, item aspect summarization, compatibility evaluation, and rating prediction
- Rule-based reward modeling with GRPO jointly optimizes reasoning traces and predictions
- RecOne (SFT cold-start + RL) achieves the best performance: MAE 0.5017 on Book, 0.3816 on Music, 0.7012 on Yelp
- RecZero with early stopping already surpasses all SFT baselines while using 97.6% fewer labels
- RL complements rather than replaces SFT — combining both yields the strongest results

## Key Quotes

> "RecZero trains a single LLM through pure RL to autonomously develop reasoning capabilities for rating prediction."

> "Unlike distillation-based methods that risk overfitting to surface-level reasoning traces, RecZero enables the LLM to acquire reasoning ability through interaction and optimization."

> "SFT memorizes, RL generalizes" — referenced finding that SFT tends to memorize training data while RL strengthens core abilities and enhances domain generalization.

## Connections

- [[Alibaba]] — primary affiliation of first author and several co-authors (Taobao & Tmall Group)
- [[NationalUniversityOfSingapore]] — affiliation of co-author Xiang Wang
- [[DeepSeek]] — DeepSeek-R1 and GRPO serve as key inspirations; DeepSeek-R1 used as teacher model for RecOne cold-start
- [[Qwen]] — Qwen2.5-7B-Instruct-1M used as the base model for RL training
- [[GRPO]] — Group Relative Policy Optimization is the core RL algorithm used
- [[ReinforcementLearningForLLMs]] — RecZero is part of the broader trend of applying RL to LLM post-training
- [[RecommendationSystems]] — addresses core challenges in reasoning-enhanced recommendation
- [[RatingPrediction]] — the specific task RecZero targets
- [[KnowledgeDistillation]] — the paradigm RecZero seeks to replace
- [[RLHF]] — related RL paradigm for LLM alignment; RecZero uses rule-based rewards instead of human feedback

## Contradictions

- No contradictions with existing wiki content (first source ingested)
