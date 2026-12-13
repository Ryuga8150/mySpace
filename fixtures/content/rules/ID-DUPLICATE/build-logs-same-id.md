---
# SYNTHETIC FIXTURE (sample content, not real). Triggers ID-DUPLICATE: two nested build-log entries with the same ID
type: project
id: sample-project-b
title: Sample project
summary: A synthetic pitch.
date: "2024-03"
state: published
status: final-cut
cover:
  url: https://example.com/sample-media/cover.jpg
  alt: A synthetic sample cover.
---

## Why I built it

A synthetic reason.

## Lessons

A synthetic lesson.

## Build log

:::build-log
```yaml
id: sample-project-b-log-2024-04-12
date: "2024-04-12"
state: published
```

### What changed

A synthetic change.
:::

:::build-log
```yaml
id: sample-project-b-log-2024-04-12
date: "2024-04-12"
state: published
```

### What changed

The same ID again.
:::
