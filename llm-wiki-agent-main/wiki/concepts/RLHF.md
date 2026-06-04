---
title: "Reinforcement Learning with Human Feedback (RLHF)"
type: concept
tags: [reinforcement-learning, llm, alignment]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

RLHF is a paradigm for aligning LLMs with human preferences. It typically uses Proximal Policy Optimization (PPO) to optimize a policy based on a reward model trained on human preference data. While effective, PPO faces challenges related to excessive memory consumption.

## Related Methods

- **PPO**: The standard RLHF algorithm; memory-intensive
- **DPO (Direct Preference Optimization)**: Simplifies RLHF by eliminating the separate reward model
- **s-DPO**: Combines DPO with softmax loss for recommendation hard negative mining
- **GRPO**: Further reduces memory by using group-relative advantages and rule-based rewards

## Connections

- [[GRPO]] — GRPO addresses PPO's memory issues while maintaining RL benefits
- [[ReinforcementLearningForLLMs]] — RLHF is a key paradigm in the field
- [[RecZero]] — RecZero uses rule-based rewards instead of human feedback
- [[DeepSeek]] — DeepSeek-R1 used GRPO instead of traditional RLHF
