---
# SYNTHETIC FIXTURE (sample content, not real). Valid published sample of the tickets collection.
collection: tickets
items:
  - id: sample-ticket-01
    number: 1
    title: Sample closed ticket
    summary: A synthetic one-liner for a closed ticket.
    date: "2024-02"
    state: published
    quest: main
    status: closed
    priority: high
    closedBy: sample-project-featured
    closedDate: "2024-08-30"
  - id: sample-ticket-02
    number: 2
    title: Sample open ticket
    summary: A synthetic one-liner for an open ticket.
    state: published
    quest: main
    status: in-progress
    priority: medium
    skills:
      - Sample Skill A
  - id: sample-ticket-03
    number: 3
    title: Sample side quest
    summary: A synthetic one-liner for a side quest that never closes.
    state: published
    quest: side
    status: never-closes
    priority: low
    tags:
      - sample personal
---
