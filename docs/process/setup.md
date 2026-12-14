# Owner setup: GitHub and Vercel

> **Status:** Proposed, in Phase A review · **Planning step:** M1 (Phase B guide) · **Last updated:** 2026-12-14
>
> **Change notes**
> - 2026-12-13: Created in M1 Phase A from the approved M1 plan (§3), for D-143, D-150 and D-152.
> - 2026-12-14: D-154: the Vercel project (§2) and the GitHub variables and secret (§3) move to M5; §4 points to the Vercel part of the verification list.

The one-time account setup that M1 needs. **The owner does every step here.** Claude never creates
accounts, never handles tokens and never changes repository settings (CLAUDE.md, workflow.md §9).

**No Google setup is needed.** Photos are external URLs (D-152), so there's no Google Cloud project,
service account, Drive folder or federation. No media-host account is needed for M1 either.

> **Never paste a token, password or secret value into a chat with Claude**, into a file in the
> repository, or into a commit. Tokens go only into the GitHub secret field described below. If one is
> ever exposed, revoke it in Vercel and create a new one.

Menu names below match GitHub and Vercel at the time of writing. If a screen looks different, follow
the closest equivalent and note the difference so this guide can be corrected.

## 1. GitHub repository
The repository is `github.com/Ryuga8150/mySpace`, on **GitHub Free** (D-150).

| # | Step | Where | How to confirm |
|---|---|---|---|
| 1 | The repository is **private** | Settings › General › Danger Zone (visibility) | The repository page shows a "Private" label |
| 2 | Write access only for trusted people | Settings › Collaborators | Only people you trust are listed |
| 3 | **Turn off** automatic deletion of merged branches (D-117) | Settings › General › Pull Requests › "Automatically delete head branches" | The box is unticked |
| 4 | GitHub Actions is enabled | Settings › Actions › General › Actions permissions | Actions are allowed for this repository |
| 5 | Default workflow permissions are **read-only** | Settings › Actions › General › Workflow permissions | "Read repository contents and packages permissions" is selected |
| 6 | Keep `main` as the default branch (`main` and `develop` keep their roles, workflow.md §3) | Settings › General › Default branch | `main` is shown once it has been pushed |

No GitHub environments are created: GitHub Free doesn't offer them for private repositories (D-150).

## 2. Vercel project (at M5, D-154)
**Not now.** The owner deferred staging and every Vercel step to v1 release prep (D-154). Until then, CI
skips the staging deploy. Do §2 and §3 at M5; setting both variables in §3 turns the deploy on.

| # | Step | How to confirm |
|---|---|---|
| 1 | Confirm the site fits the **Hobby** plan: personal, non-commercial use (D-143) | You've read Vercel's current Hobby terms and they fit |
| 2 | Create a project named for mySpace, **not connected to a Git repository**, so Vercel never deploys on its own. If the dashboard only offers importing from Git, create it with the Vercel CLI (`vercel project add`) on your own machine instead. | The project's Git settings show no connected repository |
| 3 | Turn on **Deployment Protection** for previews: Project › Settings › Deployment Protection › Vercel Authentication | Opening a preview address while signed out asks you to sign in |
| 4 | Leave production deployment unused until the v1 release (D-104) | No production deployment exists |
| 5 | Note the **project ID** (Project › Settings › General) and the **team or account ID** (team or account settings › General). These are identifiers, not secrets. | You have both values ready for §3 |
| 6 | Create a **staging token**: Account Settings › Tokens. Give it a clear name (for example `mySpace staging CI`), the narrowest scope offered, and an expiry date. **Copy it straight into §3, step 3; don't save it anywhere else.** | The token is listed in Vercel with its expiry date |

## 3. Connect them: GitHub variables and secret (at M5, D-154)
Settings › Secrets and variables › Actions.

| # | Kind | Name | Value |
|---|---|---|---|
| 1 | Variable | `VERCEL_ORG_ID` | The team or account ID from §2, step 5 |
| 2 | Variable | `VERCEL_PROJECT_ID` | The project ID from §2, step 5 |
| 3 | **Secret** | `VERCEL_TOKEN_STAGING` | The token from §2, step 6 |

**That's all.** There's no production token before v1, and no Google variables or secrets (D-150).

**The accepted residual risk (D-150):** a repository-level secret isn't technically limited to one branch,
workflow or job. The compensating controls are a guard in the full suite, QA review of every `.github/`
change, a private repository with trusted contributors only, and Deployment Protection on staging. Keep
the collaborator list short.

## 4. Tell Claude it's done
Reply in chat with which steps are complete, for example "Setup §1–§3 done". **Don't include any values.**
Claude then checks only what it can see without credentials (the workflow files and the build output), and
the rest is verified on staging against the Vercel part of [../tech/evaluation.md](../tech/evaluation.md) §14, at M5 (D-154).

## 5. Later, not now
- **Production** (at the v1 release, D-107): a production token and how it's protected are an owner decision
  then.
- **Photos:** when real content is ready, publish each photo to a host of your choice, prepared as
  [../product/content-model.md](../product/content-model.md) §8 describes (location and device data
  removed, sensibly sized, direct image URL).
- **Token expiry:** before the staging token expires, create a new one and replace the secret's value.
