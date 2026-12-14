# Templates

Copy-ready files for every entry type and block (content-model.md §9, D-057). Each one parses and
validates as a **draft** with its placeholder values marked **temp**, so nothing unfinished can publish.

- `entries/`: one template per entry type. `role`, `case-study`, `education`, `project` and `trip` are
  files of their own. `tickets` and `moments` are collection files: add another item to `items`.
  `build-log-entry` is a build-log entry you paste inside a project's file, under `## Build log`.
- `blocks/`: one template per page-level block (11). Blocks have no draft state, so a template's temp markers
  would block publishing until you replace the placeholders and clear them.

## How to add an entry

1. **Copy the template** for the type, or add an item to the collection file (tickets, moments) or to the
   project's build log.
2. **Pick the ID** (readable, unique across all content, never changed later) and keep the state as
   `draft`.
3. **Fill in the fields** from the checklist in the template (R = required, O = optional). Anything
   uncertain stays listed under `temp`.
4. **Add photo URLs**: the direct HTTPS address of each photo at its host, with alt text for each
   (or `decorative: true`). A draft may leave alt text out, but a published photo needs it. Prepare the photo first: remove location and device data, and size and
   compress it. Use a direct image address, not a sharing page.
5. **Preview locally**: drafts and temp values are visible there.
6. When ready: clear the `temp` list, set `state: published`, run the checks and fix any errors.
7. **Publish.**

Adding an entry of an existing type changes only content files (D-044, NFR-MAINT-01).

## File format in one minute

- The file starts with YAML front matter between `---` lines. Write dates in quotes: `"2024"`,
  `"2024-03"`, `"2024-04-12"`. A range is `start:` and `end:` (the end can be `now`).
- Long text goes under `##` headings, written exactly as in the template. A project's build-log entries
  are `:::build-log` entries under `## Build log`; each starts with a fenced `yaml` code block of its fields,
  then `### What changed` and `### What's next` (deeper headings such as `####` are part of the text).
- `temp:` lists the fields that are placeholders. A published entry, or any block, with a non-empty
  `temp` list blocks publishing.
- Fixture and sample IDs start with `sample-`; real content never does.
