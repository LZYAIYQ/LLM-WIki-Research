---
title: "Group Relative Policy Optimization (GRPO)"
type: concept
tags: [reinforcement-learning, llm, optimization]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

Group Relative Policy Optimization (GRPO) is an RL algorithm originally proposed by DeepSeek for mathematical reasoning. It reduces memory requirements by estimating group scores and replacing traditional reward models with rule-based reward mechanisms. For a given input, the model generates a set of outputs, and the advantage is computed as the relative performance within the group (normalized by mean and standard deviation of group rewards).

## How It Works

1. For a given input, generate a set of outputs {y_1, y_2, ..., y_G} using the current policy
2. Compute rewards for each output using rule-based reward functions
3. Derive relative advantages: A_i = (R_i - mean(R)) / std(R)
4. Optimize the policy by maximizing the GRPO objective with clipped surrogate loss and KL divergence regularization

## Key Formula

A_i = (R_i - mean({R_1, R_2, ..., R_G})) / std({R_1, R_2, ..., R_G})

## Connections

- [[RecZero]] — GRPO is the core RL algorithm used for training
- [[DeepSeek]] — GRPO was originally proposed by DeepSeek (DeepSeek-Math paper)
- [[ReinforcementLearningForLLMs]] — GRPO is a key method in the RL-for-LLMs toolkit
- [[RLHF]] — GRPO differs from PPO-based RLHF by using group-relative advantages and rule-based rewards instead of learned reward models
