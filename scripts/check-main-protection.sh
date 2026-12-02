#!/usr/bin/env bash
# Fail when main's protection no longer enforces what the release gate relies on.
#
# The release script refuses to push unless it can see main's required check, so
# a protection change is only caught at release time - after the work is done.
# This check runs on a schedule instead: it reads main's protection and fails
# when enforce_admins has been turned off, when the required status check is
# gone, or when protection itself is gone. Those are the three ways the hole
# that shipped v1.14.7 reopens.
#
# Reading branch protection needs administration permission, which the workflow's
# own GITHUB_TOKEN does not have, so the workflow passes a PROTECTION_TOKEN
# secret (fine-grained PAT with Administration: read). Without it this exits 3
# and says so, rather than reporting a clean bill of health it never checked.
#
# Usage: check-main-protection.sh
# Exit: 0 gated as expected, 1 a rule was lost, 2 misconfigured, 3 could not read.
set -uo pipefail

repo="${PROTECTION_REPO:-}"
branch="${PROTECTION_BRANCH:-main}"
expected="${PROTECTION_CONTEXTS:-secret scan / secret scan}"

if [ -z "${GH_TOKEN:-}" ] && [ -z "${GITHUB_TOKEN:-}" ]; then
	echo "main-protection: no token; set PROTECTION_TOKEN to a token with Administration: read" >&2
	exit 3
fi

if [ -z "$repo" ]; then
	repo=$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null) || repo=""
fi
[ -n "$repo" ] ||
	{ echo "main-protection: cannot resolve the repository; set PROTECTION_REPO=owner/name" >&2; exit 2; }

err=$(mktemp)
if ! json=$(gh api "repos/$repo/branches/$branch/protection" 2>"$err"); then
	msg=$(cat "$err" 2>/dev/null)
	msg=${msg%%$'\n'*}
	rm -f "$err"
	case "$msg" in
		*"Branch not protected"*|*"Not Found"*|*"404"*)
			echo "main-protection: $repo:$branch has no branch protection; nothing gates the release" >&2
			exit 1
			;;
		*"403"*|*"Forbidden"*|*"not accessible"*|*"Resource not accessible"*)
			echo "main-protection: cannot read branch protection of $repo:$branch - $msg" >&2
			echo "main-protection: PROTECTION_TOKEN needs Administration: read on this repository" >&2
			exit 3
			;;
	esac
	echo "main-protection: cannot read branch protection of $repo:$branch: ${msg:-gh failed with no message}" >&2
	exit 3
fi
rm -f "$err"

EXPECTED="$expected" REPO="$repo" BRANCH="$branch" node -e '
	const body = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
	const expected = (process.env.EXPECTED || "").split("\n").map((line) => line.trim()).filter(Boolean);
	const problems = [];

	if (!body.enforce_admins || body.enforce_admins.enabled !== true) {
		problems.push("enforce_admins is off, so an administrator can push without the required checks");
	}

	const contexts = (body.required_status_checks && body.required_status_checks.contexts) || [];
	for (const context of expected) {
		if (!contexts.includes(context)) {
			problems.push(`required status check "${context}" is missing (required now: ${contexts.join(", ") || "none"})`);
		}
	}

	if (problems.length) {
		for (const problem of problems) console.error(`main-protection: ${problem}`);
		console.error(`main-protection: restore it before the next release; see documentation/release-process.md`);
		process.exit(1);
	}

	console.log(`main-protection: ${process.env.REPO}:${process.env.BRANCH} enforces admins and requires ${expected.join(", ")}`);
' <<<"$json"
