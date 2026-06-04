---
title: "Knowledge Distillation"
type: concept
tags: [machine-learning, llm, model-compression]
sources: [reczero-reasoning-enhanced-recommender]
last_updated: 2025-10-29
---

## Overview

Knowledge distillation is a technique where a smaller "student" model learns from a larger "teacher" model. In the context of LLM-based recommendation, the teacher model (e.g., ChatGPT) generates reasoning traces, which are used to fine-tune the student model via supervised fine-tuning (SFT).

## Limitations (as identified in RecZero)

1. **Limited recommendation capability of teacher**: General-purpose LLMs lack domain-specific recommendation knowledge
2. **Costly and static supervision**: Generating reasoning data at scale is expensive; student passively consumes static outputs
3. **Superficial transfer**: Student often imitates surface-level patterns rather than acquiring genuine reasoning skills

## Connections

- [[RecZero]] — proposes RL as an alternative to distillation for recommendation
- [[RecommendationSystems]] — distillation was the dominant paradigm for LLM-based recommendation
- [[ReinforcementLearningForLLMs]] — RL addresses the limitations of distillation
