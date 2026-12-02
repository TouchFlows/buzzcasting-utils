#!/usr/bin/env bash
# Push the release commit and its version tag, then prove the tag on the remote
# is the annotated tag pointing at that commit.
#
# `git push --follow-tags` pushed the tag alongside the branch, and when that
# went wrong it went wrong silently: the tag landed lightweight on a commit that
# was not the release commit, and only `release.yml` noticed when it refused to
# publish. By then the tag existed on GitHub and had to be repaired by hand.
#
# The other half of that failure was `changelogen --release` calling the GitHub
# releases API: publishing a release whose tag is not on the remote makes GitHub
# create that tag from the default branch, lightweight, at the commit before the
# release. `release` passes `--no-github`, so the annotated tag changelogen made
# locally is the only tag, and this script pushes it explicitly.
#
# `main` is protected with a required "secret scan / secret scan" check, and that
# check comes from a workflow that runs on a push - a new commit cannot carry it
# before the push that would create it. Pushing straight to main therefore only
# worked because protection exempted administrators (enforce_admins was off),
# which is a hole, not a mechanism: every admin push skipped the scan. Status
# checks belong to the commit, not the ref, so this script pushes the release
# commit to a scratch branch first, waits for the required checks on that commit
# to pass, and only then fast-forwards main to it. Protection stays enforced for
# everyone, admins included.
#
# The gate fails closed. If main has no protection, or protection that requires
# no status checks, the script refuses to release rather than pushing unchecked -
# a green gate that silently disappears when the remote config changes is the
# hole this exists to close. A gh auth or API error is told apart from "the
# check has not run yet" and fails at once instead of polling until the timeout.
#
# Usage: push-release-tag.sh [remote]   (default: origin)
# Exit: 0 pushed and verified, 2 refused (main and the tag untouched).
set -uo pipefail

fail() {
	echo "release-tag: $*" >&2
	exit 2
}

# For the helpers below, which are called through `$( )`: `exit` there would only
# leave the subshell and the caller would carry on with an empty value. They
# report, return non-zero, and the caller exits.
refuse() {
	echo "release-tag: $*" >&2
	return 3
}

remote="${1:-${RELEASE_REMOTE:-origin}}"
tag="v$(node -p "require('./package.json').version")" || fail "cannot read package.json version"
commit=$(git rev-parse HEAD 2>/dev/null) || fail "not a git checkout"
branch=$(git rev-parse --abbrev-ref HEAD) || fail "cannot resolve HEAD"
[ "$branch" != "HEAD" ] || fail "HEAD is detached; check out the release branch before pushing $tag"

# changelogen has already committed the version bump, so anything uncommitted
# here would publish a tag whose tree is not what was tested. dist/ is exempt:
# it is tracked but rewritten by the build, and releases do not commit it.
[ -z "$(git status --porcelain -- . ':(exclude)dist')" ] || fail "working tree is dirty; commit before pushing $tag"

# The local tag is what the remote will be told to accept, so check it first.
if [ "$(git cat-file -t "refs/tags/$tag" 2>/dev/null)" != "tag" ]; then
	fail "no annotated tag $tag; changelogen --release creates it, a hand-made tag will not do"
fi
local_commit=$(git rev-parse -q --verify "refs/tags/$tag^{commit}") || fail "tag $tag does not peel to a commit"
[ "$local_commit" = "$commit" ] || fail "tag $tag points at ${local_commit:0:7} but HEAD is ${commit:0:7}"

# Resolve a tag on the remote: <peeled commit> <tag object or "">, from one call
# because `git ls-remote` prints the tag ref and its ^{} line together.
read_remote_tag() {
	local out direct peeled
	out=$(git ls-remote "$remote" "refs/tags/$tag" "refs/tags/$tag^{}") || {
		refuse "cannot read refs from $remote"
		return 3
	}
	direct=$(printf '%s\n' "$out" | awk -v ref="refs/tags/$tag" '$2 == ref { print $1 }')
	peeled=$(printf '%s\n' "$out" | awk -v ref="refs/tags/$tag^{}" '$2 == ref { print $1 }')
	if [ -z "$direct" ]; then
		echo "absent"
		return 0
	fi
	echo "${peeled:-none} $direct"
}

# owner/name of the GitHub repository behind $remote, for the protection API.
github_slug() {
	local slug="${RELEASE_REPO:-}" resolved
	if [ -n "$slug" ]; then
		printf '%s' "$slug"
		return 0
	fi
	command -v gh >/dev/null 2>&1 || {
		refuse "gh is required to read the required checks of $branch; install it or set RELEASE_REPO=owner/name"
		return 3
	}
	resolved=$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null) || resolved=""
	[ -n "$resolved" ] || {
		refuse "cannot resolve the GitHub repository for $remote; set RELEASE_REPO=owner/name"
		return 3
	}
	printf '%s' "$resolved"
}

# One required status context per line. This fails closed: no protection, no
# required checks, or an unreadable answer all stop the release, because each of
# them means main is not actually gated.
required_checks() {
	local slug=$1 json err msg body
	err=$(mktemp)
	if ! json=$(gh api "repos/$slug/branches/$branch/protection/required_status_checks" 2>"$err"); then
		msg=$(cat "$err" 2>/dev/null)
		msg=${msg%%$'\n'*}
		rm -f "$err"
		case "$msg" in
			*"Branch not protected"*|*"Not Found"*|*"404"*)
				refuse "$slug:$branch has no branch protection, so nothing would gate this release; refusing to push $tag unchecked"
				return 3
				;;
		esac
		refuse "cannot read the required checks of $slug:$branch: ${msg:-gh failed with no message}"
		return 3
	fi
	rm -f "$err"
	body=$(printf '%s' "$json" | node -e '
		let body = {};
		try { body = JSON.parse(require("node:fs").readFileSync(0, "utf8")); } catch {}
		process.stdout.write((body.contexts || []).join("\n"));
	') || {
		refuse "cannot parse the required checks of $slug:$branch"
		return 3
	}
	printf '%s' "$body"
}

# Whether a context is a plain commit status rather than a check run. Prints
# absent, status:<state(s)>, or error:<why>.
legacy_status_state() {
	local slug=$1 name=$2 out err msg state
	err=$(mktemp)
	if ! out=$(gh api "repos/$slug/commits/$commit/status" 2>"$err"); then
		msg=$(cat "$err" 2>/dev/null)
		msg=${msg%%$'\n'*}
		rm -f "$err"
		printf 'error:%s' "${msg:-gh exited non-zero}"
		return 0
	fi
	rm -f "$err"
	state=$(printf '%s' "$out" | node -e '
		const name = process.argv[1];
		let body = {};
		try { body = JSON.parse(require("node:fs").readFileSync(0, "utf8")); } catch {
			process.stdout.write("error:cannot parse the commit status response");
			process.exit(0);
		}
		const hits = (body.statuses || []).filter((entry) => entry.context === name);
		if (!hits.length) { process.stdout.write("absent"); process.exit(0); }
		process.stdout.write(`status:${hits.map((entry) => entry.state).join(",")}`);
	' "$name") || {
		printf 'error:cannot parse the commit status response'
		return 0
	}
	printf '%s' "${state:-error:empty commit status response}"
}

# State of one required check on the release commit: absent, pending, success,
# failed:<conclusion>, status:<state>, or error:<why>. Read from check runs, which
# is what a required context from a GitHub Actions workflow is. A gh/API failure is
# reported as error: rather than as absent, so the caller stops instead of
# waiting for a check it can no longer see. A required context can also be a
# plain commit status (the Statuses API, used by non-Actions CI); this gate reads
# check runs only, so finding it there is reported at once rather than polled
# against check runs that will never contain it.
check_state() {
	local slug=$1 name=$2 out err msg state
	err=$(mktemp)
	if ! out=$(gh api "repos/$slug/commits/$commit/check-runs?per_page=100" 2>"$err"); then
		msg=$(cat "$err" 2>/dev/null)
		msg=${msg%%$'\n'*}
		rm -f "$err"
		printf 'error:%s' "${msg:-gh exited non-zero}"
		return 0
	fi
	rm -f "$err"
	state=$(printf '%s' "$out" | node -e '
			const name = process.argv[1];
			let runs = [];
			try { runs = JSON.parse(require("node:fs").readFileSync(0, "utf8")).check_runs || []; } catch {}
			const mine = runs.filter((run) => run.name === name);
			if (!mine.length) { process.stdout.write("absent"); process.exit(0); }
			const bad = mine.find((run) =>
				["failure", "cancelled", "timed_out", "action_required", "stale"].includes(run.conclusion),
			);
			if (bad) { process.stdout.write(`failed:${bad.conclusion}`); process.exit(0); }
			if (mine.every((run) => run.status === "completed" && run.conclusion === "success")) {
				process.stdout.write("success");
				process.exit(0);
			}
			process.stdout.write("pending");
		' "$name") || {
		printf 'error:cannot parse the check-run response'
		return 0
	}
	case "$state" in
		absent)
			# Nothing in check runs: it may be a plain commit status, which this gate
			# can never see, so waiting for it would only run out the clock.
			legacy_status_state "$slug" "$name"
			;;
		*) printf '%s' "${state:-error:empty check-run response}" ;;
	esac
}

wait_for_checks() {
	local slug=$1 checks=$2 timeout=${RELEASE_CHECK_TIMEOUT:-900}
	local deadline=$((SECONDS + timeout)) check state waiting
	while :; do
		waiting=""
		while IFS= read -r check; do
			[ -n "$check" ] || continue
			state=$(check_state "$slug" "$check")
			case "$state" in
				success) ;;
				failed:*) fail "required check \"$check\" is ${state#failed:} on ${commit:0:7}; $branch and $tag were not pushed" ;;
				error:*) fail "check-run poll failed on ${commit:0:7}: ${state#error:} - stopping instead of waiting out the timeout" ;;
				status:*)
					fail "required check \"$check\" is a plain commit status (${state#status:}), not a check run; this gate only reads check runs, so waiting for it could never succeed"
					;;
				absent|pending) waiting="$waiting $check" ;;
				*) fail "unexpected state \"$state\" for required check \"$check\" on ${commit:0:7}" ;;
			esac
		done <<<"$checks"
		[ -z "$waiting" ] && return 0
		[ "$SECONDS" -lt "$deadline" ] ||
			fail "timed out after ${timeout}s waiting for the required checks:$waiting"
		sleep "${RELEASE_CHECK_INTERVAL:-10}"
	done
}

# Refuse before pushing anything if the remote already has this tag elsewhere.
# Overwriting it needs a deliberate force push or delete, never this script.
slug=""
checks=""
scratch=""
existing=$(read_remote_tag) || exit 2
if [ "$existing" != "absent" ]; then
	existing_commit="${existing%% *}"
	if [ "$existing_commit" = "none" ]; then
		fail "$remote already has lightweight tag $tag; delete it, or repair it, before rerunning"
	fi
	[ "$existing_commit" = "$commit" ] ||
		fail "$remote already has $tag at ${existing_commit:0:7}, not ${commit:0:7}; delete it deliberately: git push $remote :refs/tags/$tag"
	echo "release-tag: $remote already has $tag at ${commit:0:7}, verifying only"
else
	slug=$(github_slug) || exit 2
	checks=$(required_checks "$slug") || exit 2
	[ -n "$checks" ] ||
		fail "$slug:$branch requires no status checks, so nothing would gate this release; refusing to push $tag unchecked"
	scratch="refs/heads/release/$tag"
	echo "release-tag: parking $tag on release/$tag until $branch's required checks pass"
	git push --force "$remote" "HEAD:$scratch" || fail "could not push the release branch $scratch to $remote"
	wait_for_checks "$slug" "$checks"
	echo "release-tag: required checks are green on ${commit:0:7}"
	git push "$remote" "HEAD:refs/heads/$branch" || fail "could not push $branch to $remote"
	git push "$remote" "refs/tags/$tag" || fail "could not push tag $tag to $remote"
	if [ -n "$scratch" ]; then
		git push "$remote" ":$scratch" >/dev/null 2>&1 ||
			echo "release-tag: could not delete $scratch on $remote" >&2
	fi
fi

# Read the tag back: the remote, not the local tag, is what CI checks out.
after=$(read_remote_tag)
[ "$after" != "absent" ] || fail "$remote does not have $tag after pushing it"
peeled="${after%% *}"
[ "$peeled" != "none" ] || fail "$remote has $tag as a lightweight tag; CI would publish an unpeeled ref"
[ "$peeled" = "$commit" ] || fail "$remote tag $tag peels to ${peeled:0:7}, not ${commit:0:7}"

main_head=$(git ls-remote "$remote" "refs/heads/$branch" | awk '{ print $1 }')
[ "$main_head" = "$commit" ] || fail "$remote $branch is ${main_head:0:7}, not ${commit:0:7} after the push"

echo "release-tag: pushed $tag; $remote tag peels to ${commit:0:7} and $branch is at ${commit:0:7}"
