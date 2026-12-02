import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(__dirname, "..", "scripts", "check-main-protection.sh");

// Answers as the protection API does for each state the audit must catch.
const GH_STUB = `#!/usr/bin/env bash
set -u
mode="\${GH_MODE:-ok}"
case "$1 $2" in
	"repo view") printf 'test/repo\\n' ;;
	"api "*"/protection")
		case "$mode" in
			unprotected) echo "gh: Branch not protected (HTTP 404)" >&2; exit 1 ;;
			forbidden) echo "gh: Resource not accessible by integration (HTTP 403)" >&2; exit 1 ;;
			no-admins) printf '{"enforce_admins":{"enabled":false},"required_status_checks":{"contexts":["secret scan / secret scan"]}}\\n' ;;
			missing-context) printf '{"enforce_admins":{"enabled":true},"required_status_checks":{"contexts":[]}}\\n' ;;
			*) printf '{"enforce_admins":{"enabled":true},"required_status_checks":{"contexts":["secret scan / secret scan"]}}\\n' ;;
		esac
		;;
	*) echo "gh stub: unexpected $*" >&2; exit 1 ;;
esac
`;

function stub() {
	const bin = mkdtempSync(join(tmpdir(), "main-protection-"));
	writeFileSync(join(bin, "gh"), GH_STUB);
	chmodSync(join(bin, "gh"), 0o755);
	return bin;
}

function run(mode: string, options: { withToken?: boolean } = {}) {
	const { withToken = true } = options;
	const env: Record<string, string | undefined> = {
		...process.env,
		PATH: `${stub()}:${process.env.PATH ?? ""}`,
		GH_MODE: mode,
		PROTECTION_REPO: "test/repo",
		PROTECTION_BRANCH: "main",
		PROTECTION_CONTEXTS: "secret scan / secret scan",
	};
	if (withToken) {
		env.GH_TOKEN = "stub-token";
	}
	else {
		delete env.GH_TOKEN;
		delete env.GITHUB_TOKEN;
	}
	return spawnSync("bash", [script], { encoding: "utf8", env });
}

// main's protection is the only thing making the release gate real, and it lives
// in remote settings no test covers, so it is audited on a schedule.
describe("main protection audit", () => {
	it("passes when admins are enforced and the scan is required", () => {
		const result = run("ok");

		expect(result.status).toBe(0);
		expect(result.stdout).toContain("enforces admins and requires secret scan / secret scan");
	});

	it("fails when enforce_admins has been turned off", () => {
		const result = run("no-admins");

		expect(result.status).toBe(1);
		expect(result.stderr).toContain("enforce_admins is off");
	});

	it("fails when the required scan context is gone", () => {
		const result = run("missing-context");

		expect(result.status).toBe(1);
		expect(result.stderr).toContain('required status check "secret scan / secret scan" is missing');
	});

	it("fails when the branch is no longer protected at all", () => {
		const result = run("unprotected");

		expect(result.status).toBe(1);
		expect(result.stderr).toContain("has no branch protection");
	});

	// A green run that checked nothing is worse than a red one.
	it("fails closed when no token is available", () => {
		const result = run("ok", { withToken: false });

		expect(result.status).toBe(3);
		expect(result.stderr).toContain("no token");
		expect(result.stderr).toContain("PROTECTION_TOKEN");
	});

	it("explains the missing permission when the token cannot read protection", () => {
		const result = run("forbidden");

		expect(result.status).toBe(3);
		expect(result.stderr).toContain("cannot read branch protection");
		expect(result.stderr).toContain("Administration: read");
	});
});
