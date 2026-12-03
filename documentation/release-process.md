# Release process

Publishing to npm is CI-driven, triggered by pushing a version tag - not a local `npm publish` anymore.

## The flow

1. Locally, run `npm run release` (`pnpm test && pnpm run build && changelogen --release --no-github && bash scripts/push-release-tag.sh`). `changelogen` reads conventional commits since the last tag to pick the version bump, updates `CHANGELOG.md`, bumps `package.json`'s `version`, commits, and creates an annotated `vX.Y.Z` git tag. `scripts/push-release-tag.sh` then takes over: it parks the release commit on `release/vX.Y.Z`, waits for `main`'s required `secret scan / secret scan` check to pass on that commit, fast-forwards `main` to it, pushes `refs/tags/vX.Y.Z` explicitly, reads the tag back to prove it is the annotated tag peeling to the release commit, and deletes the scratch branch.

   **`--no-github` is not optional.** Without it, `changelogen --release` also creates and publishes a GitHub release through the releases API, and publishing a release whose tag is not on the remote yet makes GitHub create that tag itself - lightweight, at the default branch, which is still the commit before the release. `buzzcasting-storage` lost two releases to exactly that (`v4.2.2`, `v4.2.3`): the stray tag started the Release workflow, which failed the tag-vs-version guard, and it took a hand-deleted tag to repair. `--no-github` keeps the release off the API path entirely, so the annotated tag changelogen made locally is the only tag that exists.
2. The tag push triggers `.github/workflows/release.yml` (`on: push: tags: ['v*']`), which checks out the tagged commit, installs, builds, runs the test suite again (an independent, authoritative re-check - not just trusting the local run), verifies the tag name exactly matches `package.json`'s version (a guard against ever publishing the wrong thing if a stray tag is pushed by hand), and only then runs `npm publish`.

**Why this exists**: before this, the same local `release` script ended with `npm publish` itself - a version could be bumped/tagged/committed locally without the publish step actually completing (or without ever running `npm run release` at all after a hand-edited version bump), and nothing would notice. That happened for real: this package was hand-bumped for `EVENTS.UNSUBSCRIBE` but never actually published - only surfaced as a confusing type error in `buzzcasting-storage`'s CI (a downstream consumer expecting the new type). Moving the actual `npm publish` into CI, gated on a real tag push, means "the tag exists on GitHub" and "the version is live on npm" can no longer silently drift apart.

## Authentication: npm Trusted Publishing (OIDC)

`release.yml` has `permissions: id-token: write` and no `NODE_AUTH_TOKEN`/`NPM_TOKEN` anywhere - it authenticates via npm's [Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) feature, which trusts GitHub Actions' own short-lived OIDC identity for this specific repo + workflow file instead of a stored secret. This requires a one-time manual setup on npmjs.com (package Settings → Trusted Publisher) linking:

- Organization/user: `TouchFlows`
- Repository: `buzzcasting-utils`
- Workflow filename: `release.yml`
- No environment required

**Important**: npm's Trusted Publisher config lets you restrict a linked workflow to `npm stage publish` only, or also allow direct `npm publish` (the default changed for configurations created after 2026-09-03). This workflow runs plain `npm publish`, so direct publish must be permitted on the Trusted Publisher entry, or every release run will fail at the publish step with a permissions error.

This link was configured on npmjs.com on 2026-09-11 (found under the package's own Settings/Access page, not account-level settings). If `release.yml` ever fails with an auth/permission error and nothing else changed, check that link first - it's the one piece of this that isn't in version control and can go stale (e.g. after a package transfer, or if the workflow file is ever renamed). The publish leg is no longer untested: `v1.14.3` and `v1.14.4` (both 2026-11-26) went through `release.yml` end to end, `npm publish` succeeded with a signed provenance statement, and the registry served each version a minute or so after the run finished.

**`main` is protected against admins too.** `main` requires the `secret scan / secret scan` status check and `enforce_admins` is on, so no push - an administrator's included - can skip the scan. A required check can only be satisfied by a commit that already exists, so pushing a brand-new release commit straight to `main` is refused by design; the script satisfies the check by pushing that same commit to `release/vX.Y.Z` first (status checks attach to commits, not refs) and promoting it once the scan is green. By hand that is: `git push origin HEAD:refs/heads/release/vX.Y.Z`, wait for the Secret scan run on that commit, then `git push origin HEAD:main refs/tags/vX.Y.Z` and delete the branch. Anything else you want on `main` needs the same detour, or a pull request.

The gate fails closed. If `main` has no protection, protection that requires no status checks, or the protection or check-run API cannot be read (no `gh`, expired auth, a 403), the script exits 2 and pushes nothing - it never treats "cannot see the gate" as "no gate". A failing gh/API call during the wait also stops it at once instead of polling until the timeout, as does a required context that turns out to be a plain commit status: the gate reads check runs only, so a status could never satisfy it and waiting would just run out the clock.

## The protection itself is audited on a schedule

`Branch protection` (`.github/workflows/branch-protection.yml`, daily at 06:23 UTC and on demand) runs `scripts/check-main-protection.sh`, which fails when `main` loses `enforce_admins`, loses the `secret scan / secret scan` requirement, or loses protection entirely - the three ways the hole reopens with no release being attempted. Reading branch protection needs Administration: read, which `GITHUB_TOKEN` does not have, so the workflow authenticates with the `PROTECTION_TOKEN` secret (fine-grained PAT, Administration: read). Until that secret exists the daily run is green with a `Branch protection audit skipped` annotation on the run, so the missing setup stays visible without a permanent red run; a token that is present but cannot read protection still fails the job (exit 3).

**Do not use `git push --follow-tags` for a release.** It silently skips a tag the remote already has, so a stray tag from an earlier attempt (or a hand-made one) leaves the release commit pushed and no workflow run at all - that happened on `v1.14.3`, where a pre-existing tag pointed at the previous release's commit and its own Release run had failed the tag-vs-version guard. `scripts/push-release-tag.sh` handles this instead: it refuses when the remote already has the tag as lightweight or at another commit, pushes `main` and `refs/tags/vX.Y.Z` explicitly, and fails unless the remote tag peels to `HEAD`. Run `git ls-remote --tags origin | grep vX.Y.Z` if you want to see the remote state before you start.

## Consumers: pnpm's release-age gate (`pnpm run check:age-gate`)

Every release reaches its consumers through pnpm's `minimumReleaseAge`: a version published less than 24 hours ago makes the consuming repo's lockfile fail verification with `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` the next time its dependencies are resolved. That includes a plain `pnpm run …`, whose dependency check verifies the lockfile. So each release needs a consumer-side exemption in every repo that depends on this package and is on the pnpm gate (`buzzcasting-app`, `buzzcasting-storage`, `axa`, `axagroup`, `customers/sncf`, `backup` at the time of writing), held in that repo's `pnpm-workspace.yaml`.

**Do not hand-edit the list.** Every pnpm consumer carries `scripts/check-age-gate.mjs` (canonical copy: `buzzcasting-storage/scripts/check-age-gate.mjs`) and a `check:age-gate` script, and CI runs it on every push and pull request. After bumping a consumer, run it there:

```bash
pnpm run check:age-gate
```

It asks pnpm's own verifier which lockfile entries are inside the release-age window and compares that with the exemptions. When they disagree it exits 1 and prints the exact block to paste into `pnpm-workspace.yaml`; when they agree it exits 0. It also fails on an exemption naming a version the lockfile no longer resolves, which is exactly what a bump leaves behind.

The check runs pnpm against a throwaway `cacheDir`, because a warm pnpm cache lets `install` answer "Already up to date" and skip the policy check entirely.

**One entry per package, never two lines.** pnpm's lockfile verifier collapses several `name@version` entries for the same package to the **first** one, so an appended second line is ignored and the gate still fails while `pnpm config list` shows every entry. Measured on 2026-11-26 with `buzzcasting-utils@1.14.3`: listing `1.14.2` and `1.14.3` as two lines failed with the violation; a single `buzzcasting-utils@1.14.2 || 1.14.3` entry passed. pnpm 12.15.0, which every consumer now runs, merges the two into one `a || b` union when it writes the entry itself (the older 11.5.2 appended a second line instead), which is why the check refuses both versions sitting on separate lines.

**Stale entries now drop themselves.** Every consumer sets `minimumReleaseAgeExcludePrune: true` in `pnpm-workspace.yaml`, and pnpm 12.15.0 reads it on a resolving install: an exemption whose version the lockfile no longer resolves is removed from the list instead of waiting for a hand edit. So a bump no longer has to be followed by deleting the old entry, and the check's stale-exemption failure is the safety net for a repo whose install has not run yet rather than the normal way entries disappear.

```yaml
# what the check prints, and what belongs in pnpm-workspace.yaml:
minimumReleaseAgeExclude:
  - buzzcasting-utils@1.14.6
# a union, when the lockfile resolves more than one copy:
#   - buzzcasting-utils@1.14.4 || 1.14.6
```

- The exemption is **temporary**: once the version is a day old it passes on its own, and the next bump removes it from the lockfile, at which point `minimumReleaseAgeExcludePrune` drops the entry on that install and the check reports it as stale only if that install has not happened yet.
- A resolving command writes the entry for you: `pnpm update <pkg>@<version>` (or `pnpm add`) adds it, while a hand-edited `package.json` followed by `install` does not — that install fails verification instead.
- In a non-TTY shell a `pnpm run` can abort with `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`; `CI=true pnpm …` bypasses the prompt (the check sets it itself).

## What's unchanged

- `npm run changelog` (`changelogen` alone) previews the next changelog. It no longer passes `--release`, because that committed, tagged and published a GitHub release just to print the notes.
- `.github/workflows/main.yml` (added alongside this) runs build+test on every push/PR, independent of releases.
