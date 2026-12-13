---
# TICKET TEMPLATE (content-model.md §9.1). Tickets share one collection file: add another item to "items".
# R = required, O = optional.
collection: tickets
items:
  - id: ticket-07 # R. "ticket-" and the number with at least two digits (ticket-07, ticket-123). Must agree with the number.
    number: 7 # R. Tickets are ordered by number.
    title: Replace with the title # R
    summary: Replace with the one-liner # R
    quest: side # R. main | side
    status: open # R. open | in-progress | closed | never-closes
    priority: medium # R. high | medium | low
    state: draft # R. draft | published
    # date: "2026-01" # O. The opened date.
    # closedBy: some-entry-id # R when the status is closed.
    # closedDate: "2026-06-01" # R when the status is closed.
    skills: [] # O
    tags: [] # O
    links: [] # O
    related: [] # O
    temp:
      - id
      - title
      - summary
---
