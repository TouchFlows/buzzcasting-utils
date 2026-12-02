#!/usr/bin/env bash
# Fail when main's branch protection no longer enforces what the release gate
# relies on: enforce_admins on, and the "secret scan / secret scan" context
# required. Both live in remote settings no test covers, so a change is
# otherwise only noticed when a release ships unchecked.
#
# Reading branch protection needs Administration: read, which GITHUB_TOKEN does
# not have. The workflow passes PROTECTION_TOKEN and skips with a notice when it
# is unset, so a token that is present but cannot read is an error, not a skip.
#
# Usage: check-main-protection.sh
# Exit: 0 gated as expected, 1 a rule was lost, 2 misconfigured, 3 could not read.
set -uo pipefail

required="secret scan / secret scan"

# Actions always sets GITHUB_REPOSITORY; without it a bad token would fail at
# `gh repo view` and be reported as an unknown repository instead of as auth.
repo="${GITHUB_REPOSITORY:-}"
if [ -z "$repo" ]; then
	repo=$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null) || repo=""
fi
[ -n "$repo" ] ||
	{ echo "main-protection: cannot resolve the repository; run this inside the checkout" >&2; exit 2; }

if ! json=$(gh api "repos/$repo/branches/main/protection" 2>&1); then
	# gh writes "gh: <reason> (HTTP nnn)" to stderr next to the JSON error body.
	msg=$(printf '%s' "$json" | grep -m1 -o 'gh: .*' || true)
	msg=${msg%$'\r'}
	msg=${msg:-${json%%$'\n'*}}
	if [[ "$msg" == *"Branch not protected"* ]]; then
		echo "main-protection: $repo:main has no branch protection; nothing gates the release" >&2
		exit 1
	fi
	hint=""
	case "$msg" in
		*"401"*|*"Bad credentials"*)
			hint=" (PROTECTION_TOKEN is invalid or expired)"
			;;
		*"403"*|*"Forbidden"*|*"Resource not accessible"*)
			hint=" (PROTECTION_TOKEN needs Administration: read on this repository)"
			;;
	esac
	echo "main-protection: cannot read branch protection of $repo:main: ${msg:-gh failed with no message}$hint" >&2
	exit 3
fi

if ! REQUIRED="$required" node -e '
const body = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
const required = process.env.REQUIRED;
const contexts = body.required_status_checks?.contexts ?? [];
const problems = [];

if (body.enforce_admins?.enabled !== true) {
	problems.push("enforce_admins is off, so an administrator can push without the required checks");
}
if (!contexts.includes(required)) {
	problems.push(`required status check "${required}" is missing (required now: ${contexts.join(", ") || "none"})`);
}

for (const problem of problems) console.error(`main-protection: ${problem}`);
process.exit(problems.length ? 1 : 0);
' <<<"$json"; then
	echo "main-protection: main no longer guarantees the release gate; restore it before the next release (see documentation/release-process.md)" >&2
	exit 1
fi

echo "main-protection: $repo:main enforces admins and requires $required"
