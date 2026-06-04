---
title: "Reinforcement Learning for LLMs"
type: concept
tags: [reinforcement-learning, llm, post-training]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

Reinforcement learning (RL) has become a key technique for LLM post-training, enabling models to develop capabilities beyond what supervised fine-tuning (SFT) alone can achieve. Key paradigms include RLHF (RL with Human Feedback), DPO (Direct Preference Optimization), and GRPO.

## Key Findings from Literature

- "SFT memorizes, RL generalizes" — SFT tends to memorize training data while RL strengthens core abilities
- "SFT or RL" — SFT often leads to imitation of "pseudoreasoning paths" that contain redundant or incorrect reasoning
- DeepSeek-R1 demonstrated that pure RL can incentivize reasoning capabilities without SFT

## Methods

| Method | Reward Source | Key Feature |
|---|---|---|
| RLHF/PPO | Human preferences | Alignment with human values |
| DPO | Preference pairs | Simplified, no separate reward model |
| GRPO | Rule-based rewards | Group-relative advantages, memory efficient |

## Connections

- [[RecZero]] — applies RL to recommendation domain
- [[GRPO]] — the specific RL algorithm used in RecZero
- [[RLHF]] — the broader RL-with-feedback paradigm
- [[DeepSeek]] — DeepSeek-R1 pioneered RL-based reasoning incentivization
