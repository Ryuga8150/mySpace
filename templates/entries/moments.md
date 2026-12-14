---
# MOMENT TEMPLATE (content-model.md §9.1). Moments share one collection file: add another item to "items".
# R = required, O = optional.
collection: moments
items:
  - id: replace-with-moment-id # R
    title: Replace with the title # R
    summary: Replace with the one-liner # R
    date: "2026-01" # R. A single date: 2026, 2026-01 or 2026-01-15.
    track: life # R. work | school | builds | travel | life
    state: draft # R. draft | published
    # place: City, Country # O
    skills: [] # O
    tags: [] # O
    links: [] # O
    related: [] # O
    temp:
      - id
      - title
      - summary
      - date
---
