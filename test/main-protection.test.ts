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

function run(mode: string) {
	const bin = mkdtempSync(join(tmpdir(), "main-protection-"));
	writeFileSync(join(bin, "gh"), GH_STUB);
	chmodSync(join(bin, "gh"), 0o755);
	return spawnSync("bash", [script], {
		encoding: "utf8",
		env: {
			...process.env,
			PATH: `${bin}:${process.env.PATH ?? ""}`,
			GH_MODE: mode,
			GH_TOKEN: "stub-token",
		},
	});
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

	it("fails hard when the token cannot read protection", () => {
		const result = run("forbidden");

		expect(result.status).toBe(3);
		expect(result.stderr).toContain("cannot read branch protection");
		expect(result.stderr).toContain("Administration: read");
	});
});
