---
# ROLE TEMPLATE (content-model.md §9.1). Own file. R = required, O = optional.
# Copy this file, name it after the ID, fill in the fields, clear the temp list, then set state to published.
type: role
id: replace-with-role-id # R. Readable, unique across all content, never changed later.
title: Replace with the job title # R
company: Replace with the company # R
summary: Replace with a one-line context for the role # R (context line)
place: Replace with the location # R
date: # R. A range. The end can be "now" (at most one published role may end in now).
  start: "2024-06"
  end: "2025-01"
state: draft # R. draft | published
caseStudies: [] # O. Case study IDs, in order. 2 to 4 is the guideline.
skills: [] # O. Names from the skills list.
tags: [] # O. Names from the tags list.
links: [] # O. Each is: { label: ..., url: https://... }
related: [] # O. IDs of other entries.
temp: # Placeholder values to replace before launch. Clear this list when they are all real.
  - id
  - title
  - company
  - summary
  - place
  - date
---
