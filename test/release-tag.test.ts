import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(__dirname, "..", "scripts", "push-release-tag.sh");

// A throwaway repository with a bare `origin`, so the script's push and its
// `ls-remote` readback run against a real remote rather than a stub.
function repository(version = "1.0.0") {
	const root = mkdtempSync(join(tmpdir(), "release-tag-"));
	const remote = join(root, "remote.git");
	const work = join(root, "work");
	execFileSync("git", ["init", "--bare", "-q", remote]);
	execFileSync("git", ["init", "-q", "-b", "main", work]);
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
	return { work, remote, git };
}

function run(cwd: string) {
	return spawnSync("bash", [script], { cwd, encoding: "utf8" });
}

function remoteTag(work: string, tag: string) {
	return execFileSync("git", ["ls-remote", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`], {
		cwd: work,
		encoding: "utf8",
	});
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

		const result = run(repo.work);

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

		const result = run(repo.work);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("no annotated tag v1.0.0");
		expect(remoteTag(repo.work, "v1.0.0").trim()).toBe("");
	});

	it("refuses a tag that points away from the release commit", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		writeFileSync(join(repo.work, "README.md"), "docs\n");
		repo.git("add", "README.md");
		repo.git("commit", "-q", "-m", "docs: touch");

		const result = run(repo.work);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("points at");
	});

	it("does not overwrite a tag that already exists elsewhere on the remote", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		expect(run(repo.work).status).toBe(0);
		const tagged = repo.git("rev-parse", "HEAD").trim();

		writeFileSync(join(repo.work, "README.md"), "more docs\n");
		repo.git("add", "README.md");
		repo.git("commit", "-q", "-m", "docs: another touch");
		// Local tag rebuilt at the new HEAD while the remote still has the old one.
		repo.git("tag", "-f", "-a", "v1.0.0", "-m", "v1.0.0");

		const result = run(repo.work);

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

		const result = run(repo.work);

		expect(result.status).toBe(0);
		expect(result.stdout).toContain("peels to");
	});

	// Anything else uncommitted means the tag would ship a tree that was never
	// tested or released.
	it("refuses an untracked file left in the working tree", () => {
		const repo = repository();
		repo.git("tag", "-a", "v1.0.0", "-m", "v1.0.0");
		writeFileSync(join(repo.work, "stray.yaml"), "oops: true\n");

		const result = run(repo.work);

		expect(result.status).toBe(2);
		expect(result.stderr).toContain("working tree is dirty");
	});
});
