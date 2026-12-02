#!/usr/bin/env bash
# Push the release commit and its version tag, then prove the tag on the remote
# is the annotated tag pointing at that commit.
#
# `git push --follow-tags` pushed the tag alongside the branch, and when that
# went wrong it went wrong silently: the tag landed lightweight on a commit that
# was not the release commit, and only `release.yml` noticed when it refused to
# publish ("Tag v1.13.3 does not match package.json version v1.13.4"). By then
# the tag existed on GitHub and had to be repaired by hand.
#
# The other half of that failure was `changelogen --release` calling the GitHub
# releases API: it creates a draft release and publishes it, and publishing a
# release whose tag is not on the remote yet makes GitHub create that tag from
# the default branch - lightweight, at the commit before the release. `release`
# now passes `--no-github`, so the only tag is the annotated one changelogen
# made locally, and this script pushes it explicitly and reads it back.
#
# Usage: push-release-tag.sh [remote]   (default: origin)
# Exit: 0 pushed and verified, 2 refused (nothing pushed).
set -uo pipefail

fail() {
	echo "release-tag: $*" >&2
	exit 2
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
	out=$(git ls-remote "$remote" "refs/tags/$tag" "refs/tags/$tag^{}") || fail "cannot read refs from $remote"
	direct=$(printf '%s\n' "$out" | awk -v ref="refs/tags/$tag" '$2 == ref { print $1 }')
	peeled=$(printf '%s\n' "$out" | awk -v ref="refs/tags/$tag^{}" '$2 == ref { print $1 }')
	if [ -z "$direct" ]; then
		echo "absent"
		return 0
	fi
	echo "${peeled:-none} $direct"
}

# Refuse before pushing anything if the remote already has this tag elsewhere.
# Overwriting it needs a deliberate force push or delete, never this script.
existing=$(read_remote_tag)
if [ "$existing" != "absent" ]; then
	existing_commit="${existing%% *}"
	if [ "$existing_commit" = "none" ]; then
		fail "$remote already has lightweight tag $tag; delete it, or repair it, before rerunning"
	fi
	[ "$existing_commit" = "$commit" ] ||
		fail "$remote already has $tag at ${existing_commit:0:7}, not ${commit:0:7}; delete it deliberately: git push $remote :refs/tags/$tag"
	echo "release-tag: $remote already has $tag at ${commit:0:7}, verifying only"
else
	git push "$remote" "HEAD:refs/heads/$branch" || fail "could not push $branch to $remote"
	git push "$remote" "refs/tags/$tag" || fail "could not push tag $tag to $remote"
fi

# Read the tag back: the remote, not the local tag, is what CI checks out.
after=$(read_remote_tag)
[ "$after" != "absent" ] || fail "$remote does not have $tag after pushing it"
peeled="${after%% *}"
[ "$peeled" != "none" ] || fail "$remote has $tag as a lightweight tag; CI would publish an unpeeled ref"
[ "$peeled" = "$commit" ] || fail "$remote tag $tag peels to ${peeled:0:7}, not ${commit:0:7}"

echo "release-tag: pushed $tag; $remote tag peels to ${commit:0:7}"
