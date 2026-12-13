# Media fixtures

> Test data only. Everything here is **SYNTHETIC**: none of these addresses is a real photo, and
> **no test or build step contacts them** (D-152: mySpace never fetches, downloads or processes media).

`urls.ts` lists fixed example photo addresses on the reserved test domain `example.com`, for the
pages and tests of T6 and T7 to use in place of real photos. They are deterministic: the same address, every
run, and no host is ever contacted.

| Name              | Use it for                              |
| ----------------- | --------------------------------------- |
| `hero`            | the hero photo                          |
| `cover`           | a project, trip or case-study cover     |
| `photo(n)`        | the nth photo of a gallery (`1`, `2`, ...) |
| `previewCard`     | the site-settings preview card image    |
| `diagram`         | a case-study diagram                    |

`BAD_URLS` lists addresses each media URL rule rejects (relative, `http:`, a sharing page), for tests that
need to see a refusal. Content fixtures for the rules themselves are under
`fixtures/content/rules/MEDIA-URL-SYNTAX/`, `MEDIA-URL-HTTPS/` and `MEDIA-SHARING-PAGE/`.

Real photos are never kept in this repository. The owner publishes them at a stable HTTPS address and puts
that address in the content (D-152).
