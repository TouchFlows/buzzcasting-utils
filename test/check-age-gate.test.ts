import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { pnpmInstallCommand, releaseAgePolicy } from "../scripts/check-age-gate.mjs";

/* Windows ships pnpm only as a pnpm.cmd shim, and Node refuses to spawn a .cmd
   without a shell (EINVAL) - the failure that broke every Windows run of this
   check. A shell takes a single command line and concatenates it without
   escaping, so this pins both halves of the shape: the one command string, and
   the empty argv that keeps spawnSync from appending anything unquoted. */
describe("pnpmInstallCommand", () => {
	const cacheDir = "C:\\Users\\runner admin\\AppData\\Local\\Temp\\check-age-gate-abc123";

	it("spawns pnpm.cmd through a shell on windows, as one quoted command line", () => {
		const command = pnpmInstallCommand({ platform: "win32", cacheDir });

		expect(command.shell).toBe(true);
		expect(command.command).toBe(
			"pnpm.cmd install --frozen-lockfile --lockfile-only --ignore-scripts --no-trust-lockfile "
			+ `--config.cacheDir="${cacheDir}"`,
		);
		/* a shell gets the command line above; any argv here is appended unquoted */
		expect(command.args).toEqual([]);
	});

	it("spawns pnpm directly with an argv outside windows", () => {
		const command = pnpmInstallCommand({ platform: "linux", cacheDir: "/tmp/check-age-gate-abc123" });

		expect(command.shell).toBe(false);
		expect(command.command).toBe("pnpm");
		expect(command.args).toEqual([
			"install",
			"--frozen-lockfile",
			"--lockfile-only",
			"--ignore-scripts",
			"--no-trust-lockfile",
			"--config.cacheDir=/tmp/check-age-gate-abc123",
		]);
	});
});

/* The gate compares pnpm's rejections against the exemptions, so a workspace
   that turns the window off makes both sides empty and the check pass without
   proving anything. Requiring a positive window is what keeps that from being
   silently reachable by deleting a line or writing `0`. */
describe("releaseAgePolicy", () => {
	it("reads a positive window, quoted and commented", () => {
		expect(releaseAgePolicy("minimumReleaseAge: 1440\n").minutes).toBe(1440);
		expect(releaseAgePolicy("minimumReleaseAge: '10080' # a week\n").minutes).toBe(10080);
	});

	it("refuses a workspace that states no window", () => {
		const policy = releaseAgePolicy("minimumReleaseAgeExcludePrune: true\n");

		expect(policy.ok).toBe(false);
		expect(policy.problem).toContain("no minimumReleaseAge");
	});

	it("refuses zero, which switches the policy off", () => {
		expect(releaseAgePolicy("minimumReleaseAge: 0\n").ok).toBe(false);
		expect(releaseAgePolicy("minimumReleaseAge: -1\n").ok).toBe(false);
		expect(releaseAgePolicy("minimumReleaseAge:\n").ok).toBe(false);
	});
});

describe("check-age-gate without a release-age window", () => {
	it("exits 2 before running pnpm, naming the missing setting", () => {
		const repoDir = mkdtempSync(join(tmpdir(), "check-age-gate-"));
		writeFileSync(join(repoDir, "pnpm-workspace.yaml"), "minimumReleaseAge: 0\n");
		writeFileSync(join(repoDir, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");

		const result = spawnSync(
			process.execPath,
			[join(__dirname, "..", "scripts", "check-age-gate.mjs"), repoDir],
			{ encoding: "utf8" },
		);

		/* 2, not 1: a mismatch is a fixable exemption, this is a broken policy */
		expect(result.status).toBe(2);
		expect(result.stderr).toContain("minimumReleaseAge");
		expect(result.stdout).toBe("");
	});
});
