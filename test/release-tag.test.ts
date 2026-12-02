import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(__dirname, "..", "scripts", "push-release-tag.sh");

// Stands in for the GitHub API. `main` requires one status context, which the
// script must see green on the release commit before it moves `main`. The modes
// are the failures the gate has to treat as refusals rather than waiting.
const GH_STUB = `#!/usr/bin/env bash
set -u
printf '%s\\n' "$*" >> "\${GH_LOG:-/dev/null}"
mode="\${GH_MODE:-pass}"
case "$1 $2" in
	"repo view") printf 'test/repo\\n' ;;
	"api "*"protection/required_status_checks")
		case "$mode" in
			unprotected) echo "gh: Branch not protected (HTTP 404)" >&2; exit 1 ;;
			api-error) echo "gh: Forbidden (HTTP 403)" >&2; exit 1 ;;
			no-checks) printf '{"contexts":[]}\\n' ;;
			*) printf '{"contexts":["secret scan / secret scan"]}\\n' ;;
		esac
		;;
	"api "*"check-runs?per_page=100")
		case "$mode" in
			check-error) echo "gh: HTTP 401: Bad credentials" >&2; exit 1 ;;
			status-context) printf '{"check_runs":[]}\n' ;;
			fail) printf '{"check_runs":[{"name":"secret scan / secret scan","status":"completed","conclusion":"failure"}]}\\n' ;;
			*) printf '{"check_runs":[{"name":"secret scan / secret scan","status":"completed","conclusion":"success"}]}\\n' ;;
		esac
		;;
	"api "*"commits/"*"/status")
		if [ "$mode" = "status-context" ]; then
			printf '{"state":"pending","statuses":[{"context":"secret scan / secret scan","state":"success"}]}\n'
		else
			printf '{"state":"pending","statuses":[]}\n'
		fi
		;;
	*) echo "gh stub: unexpected $*" >&2; exit 1 ;;
esac
`;

// A throwaway repository with a bare `origin` and a `gh` on PATH, so the
// script's pushes and its API reads run against something real rather than a
// stub of the script itself.
function repository(version = "1.0.0") {
	const root = mkdtempSync(join(tmpdir(), "release-tag-"));
	const remote = join(root, "remote.git");
	const work = join(root, "work");
	const bin = join(root, "bin");
	const log = join(root, "gh.log");
	execFileSync("git", ["init", "--bare", "-q", remote]);
	execFileSync("git", ["init", "-q", "-b", "main", work]);
	execFileSync("mkdir", ["-p", bin]);
	writeFileSync(join(bin, "gh"), GH_STUB);
	chmodSync(join(bin, "gh"), 0o755);
	writeFileSync(log, "");
	const git = (...args: string[]) =>
		execFileSync(
			"git",
			["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args],
			{ cwd: work, encoding: "utf8" },
		);
	git("remote", "add", "origin", remote);
	writeFileSync(join(work, "package.json"), `${JSON.stringify({ name: "release-tag-test", version })}\n`);
	git("add", "package.json");
	git("commit", "-q", "-m", `chore(release): v${version}`);
	return { work, remote, git, bin, log };
}

function run(
	repo: { work: string; bin: string; log: string },
	mode = "pass",
	env: Record<string, string> = {},
) {
	return spawnSync("bash", [script], {
		cwd: repo.work,
		encoding: "utf8",
		env: {
			...process.env,
			PATH: `${repo.bin}:${process.env.PATH ?? ""}`,
			GH_MODE: mode,
			GH_LOG: repo.log,
			RELEASE_CHECK_INTERVAL: "1",
			RELEASE_CHECK_TIMEOUT: "30",
			...env,
		},
	});
}

function remoteRefs(work: string) {
	return execFileSync("git", ["ls-remote", "origin"], { cwd: work, encoding: "utf8" });
}

function remoteTag(work: string, tag: string) {
	return execFileSync("git", ["ls-remote", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`], {
		cwd: work,
		encoding: "utf8",
	});
}

function ghLog(repo: { log: string }) {
	return existsSync(repo.log) ? readFileSync(repo.log, "utf8") : "";
}

// changelogen's --release used to create a GitHub release, and publishing a
// release whose tag is not on the remote yet makes GitHub create that tag
// itself - lightweight, from the default branch, at the commit before the
// release. That stray tag started the Release workflow, which refused to
// publish, and the release had to be repaired by hand. The release path must
// keep changelogen off the GitHub API and push the annotated tag itself.
describe("release script", () => {
	const root = join(__dirname, "..");
	const scripts = (
		JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as {
			scripts: Record<string, string>;
		}
	).scripts;

	it("keeps changelogen away from GitHub releases", () => {
		expect(scripts.release).toContain("changelogen --release --no-github");
		expect(scripts.release).toContain("push-release-tag.sh");
	});

	it("does not release from the changelog preview script", () => {
		expect(scripts.changelog).toBe("changelogen");
	});

	it("has release.yml refuse a tag that is not annotated", () => {
		const workflow = readFileSync(join(root, ".github", "workflows", "release.yml"), "utf8");
		expect(workflow).toContain("Verify the pushed tag is annotated");
		expect(workflow).toContain('"$kind" != "tag"');
	});

	// The check has to run before npm publish, and before the version guard, so a
	// lightweight tag never reaches the registry.
	it("checks the tag annotation before checking the version and publishing", () => {
		const workflow = readFileSync(join(root, ".github", "workflows", "release.yml"), "utf8");
		const annotated = workflow.indexOf("Verify the pushed tag is annotated");
		const version = workflow.indexOf("Verify tag matches package.json version");
		const publish = workflow.indexOf("npm publish");
		expect(annotated).toBeGreaterThan(-1);
		expect(annotated).toBeLessThan(version);
		expect(version).toBeLessThan(publish);
	});
});

describe("push release tag", () => {
	it("pushes the branch and the annotated tag, then verifies the peeled commit", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain("peels to");
		const head = repo.git("rev-parse", "HEAD").trim();
		const refs = remoteTag(repo.work, "v1.0.0");
		expect(refs).toContain("refs/tags/v1.0.0^{}");
		expect(refs).toMatch(new RegExp(`${head}\\s+refs/tags/v1\\.0\\.0\\^\\{\\}$`, "m"));
	});

	// The regression: a lightweight tag is what a stray release left on the
	// remote, and the script must refuse it instead of reporting success.
	it("refuses a lightweight tag and pushes nothing", () => {
		const repo = repository();
		repo.git("tag", "v1.0.0");

		const result = run(repo);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("no annotated tag v1.0.0");
		expect(remoteTag(repo.work, "v1.0.0").trim()).toBe("");
		expect(remoteRefs(repo.work).trim()).toBe("");
	});

	it("refuses a tag that points away from the release commit", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		writeFileSync(join(repo.work, "README.md"), "docs\n");
		repo.git("add", "README.md");
		repo.git("commit", "-q", "-m", "docs: touch");

		const result = run(repo);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("points at");
	});

	it("does not overwrite a tag that already exists elsewhere on the remote", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		expect(run(repo).status).toBe(0);
		const tagged = repo.git("rev-parse", "HEAD").trim();

		writeFileSync(join(repo.work, "README.md"), "more docs\n");
		repo.git("add", "README.md");
		repo.git("commit", "-q", "-m", "docs: another touch");
		// Local tag rebuilt at the new HEAD while the remote still has the old one.
		repo.git("tag", "-f", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("already has v1.0.0");
		expect(remoteTag(repo.work, "v1.0.0")).toContain(tagged);
	});

	// The release runs `pnpm run build` after changelogen commits, and dist/ is
	// tracked, so a rebuilt bundle must not read as an uncommitted release.
	it("tolerates the rebuilt dist/ that the release build rewrites", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		execFileSync("mkdir", ["-p", join(repo.work, "dist")]);
		writeFileSync(join(repo.work, "dist", "bundle.js"), "export {}\n");

		const result = run(repo);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain("peels to");
	});

	// Anything else uncommitted means the tag would ship a tree that was never
	// tested or released.
	it("refuses an untracked file left in the working tree", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		writeFileSync(join(repo.work, "stray.yaml"), "oops: true\n");

		const result = run(repo);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("working tree is dirty");
	});
});

// main requires a check that a workflow only produces for an existing commit, so
// the release commit has to earn it on a scratch branch before main moves. This
// is what lets enforce_admins stay on: without the detour the only way to push
// a release was as an admin who bypasses the check entirely.
describe("release branch gate", () => {
	it("parks the commit on a scratch branch, waits for the check, then promotes it", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		const head = repo.git("rev-parse", "HEAD").trim();

		const result = run(repo);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain("required checks are green");
		// The check was read for the release commit, not for the branch tip name.
		expect(ghLog(repo)).toMatch(new RegExp(`commits/${head}/check-runs`));
		// main is at the release commit and the scratch branch is gone.
		const refs = remoteRefs(repo.work);
		expect(refs).toMatch(new RegExp(`${head}\\s+refs/heads/main`));
		expect(refs).not.toContain("refs/heads/release/v1.0.0");
	});

	it("leaves main untouched when the required check fails", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo, "fail");

		expect(result.status).toBe(2);
		expect(result.stderr).toContain('required check "secret scan / secret scan" is failure');
		const refs = remoteRefs(repo.work);
		expect(refs).not.toContain("refs/heads/main");
		expect(refs).not.toContain("refs/tags/v1.0.0");
	});

	// Fail closed: an unprotected branch was previously read as "nothing to
	// wait for" and the release went out unchecked.
	it("refuses to release when main has no protection at all", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo, "unprotected");

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("has no branch protection");
		expect(remoteRefs(repo.work).trim()).toBe("");
	});

	it("refuses to release when main requires no status checks", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo, "no-checks");

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("requires no status checks");
		expect(remoteRefs(repo.work).trim()).toBe("");
	});

	it("refuses when the protection API cannot be read", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo, "api-error");

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("cannot read the required checks");
		expect(result.stderr).toContain("Forbidden");
		expect(remoteRefs(repo.work).trim()).toBe("");
	});

	// A required context can be a plain commit status (the Statuses API) rather
	// than a check run. This gate only reads check runs, so a status could never
	// turn green in its eyes and the release would sit until the timeout.
	it("stops at once when a required context is a plain commit status", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const started = Date.now();
		const result = run(repo, "status-context", { RELEASE_CHECK_TIMEOUT: "120" });
		const elapsed = Date.now() - started;

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("is a plain commit status");
		expect(result.stderr).not.toContain("timed out");
		expect(elapsed).toBeLessThan(15000);
		expect(remoteRefs(repo.work)).not.toContain("refs/heads/main");
	});

	// A gh auth failure during the poll used to look like "the check has not run
	// yet", so the release sat there until the timeout. It must stop at once.
	it("stops immediately when the check-run poll fails", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");

		const started = Date.now();
		const result = run(repo, "check-error", { RELEASE_CHECK_TIMEOUT: "120" });
		const elapsed = Date.now() - started;

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("check-run poll failed");
		expect(result.stderr).toContain("Bad credentials");
		expect(result.stderr).not.toContain("timed out");
		expect(elapsed).toBeLessThan(15000);
		// The scratch branch is left behind for inspection, and main is untouched.
		const refs = remoteRefs(repo.work);
		expect(refs).not.toContain("refs/heads/main");
		expect(refs).not.toContain("refs/tags/v1.0.0");
	});
});
