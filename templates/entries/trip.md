---
# TRIP TEMPLATE (content-model.md §9.1). Own file. R = required, O = optional.
type: trip
id: replace-with-trip-id # R
title: Replace with the title # R
summary: Replace with a one-line summary # R
date: # R. A range. This is the authoritative trip date.
  start: "2025-09-03"
  end: "2025-09-11"
state: draft # R. draft | published
cover: # R. A photo.
  url: https://example.com/replace-with-photo.jpg
  alt: Describe the photo for someone who can't see it. # Needed before publishing, unless decorative: true.
places: # R. City level.
  - name: Replace with the city
    country: Replace with the country
photos: # R. Each photo needs alt text unless it has "decorative: true".
  - url: https://example.com/replace-with-photo.jpg
    alt: Describe the photo for someone who can't see it. # Needed before publishing, unless decorative: true.
fieldNotes: [] # O. One-liners.
tags: [] # O. For example "work trip" or "personal".
skills: [] # O
links: [] # O
related: [] # O
temp:
  - id
  - title
  - summary
  - date
  - cover
  - places
  - photos
  - story
---

## Story

Replace with the short story of the trip.
