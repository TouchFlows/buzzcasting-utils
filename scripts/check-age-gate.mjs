#!/usr/bin/env node
/**
 * check-age-gate.mjs - keep pnpm's release-age exemptions honest.
 *
 * pnpm rejects a resolved version published less than `minimumReleaseAge`
 * (24 h by default) ago. A repo that consumes a first-party release has to
 * exempt that exact version in pnpm-workspace.yaml, and pnpm's own list
 * handling has two traps:
 *
 *   - several entries for the same package are collapsed to the first one, so
 *     appending a second line is ignored and the gate still fails (pnpm 11.5.2
 *     appends; 11.22.0 and later merge the two into one `a || b` entry);
 *   - entries are never dropped on their own, so a stale exemption keeps a
 *     release-age hole open long after its version left the lockfile. The
 *     comparison below reports those as well as missing exemptions.
 *
 * This asks pnpm itself which lockfile entries fail the gate (no age policy is
 * re-implemented here, and `--lockfile-only` means no node_modules work), then
 * compares that against pnpm-workspace.yaml. When they disagree it prints the
 * exact block to write and exits 1. The verification runs against a throwaway
 * pnpm cache dir, because a warm cache lets pnpm skip the policy check.
 *
 * It refuses to run (exit 2) unless the workspace states a positive
 * `minimumReleaseAge`: with the window off -- `0`, or absent on a pnpm older
 * than 11 that defaults it to 0 -- pnpm rejects nothing and the comparison
 * below would pass vacuously.
 *
 * Usage:
 *   node scripts/check-age-gate.mjs [repoDir]
 *
 * Exit codes:
 *   0  every entry inside the release-age window is exempted, nothing stale
 *   1  the workspace file and the lockfile disagree (fix printed)
 *   2  the check could not run (no pnpm, no workspace file, stale lockfile,
 *      no positive minimumReleaseAge)
 *
 * This file is copied into every pnpm repo; buzzcasting-storage/scripts holds
 * the canonical version. Keep the copies in step: the logic is identical, and
 * only the formatting of this copy follows this repo's eslint config.
 * `node scripts/rollout-copies.mjs` carries an edit across and waits for the
 * `Copies drift` run that proves every copy took it. That run reads the copies
 * through the contents API, whose answer is at most a minute old, and it reads
 * all five siblings at once and looks every few seconds at first, so a copy that
 * lands mid-wave is noticed almost at once instead of behind
 * raw.githubusercontent.com's five-minute cache.
 * The wave that carries the edit starts the checkouts' sync-and-push steps
 * together, except a checkout that follows another (backup adopts the
 * app's remote), which starts once those have pushed; its runner spawns each
 * command asynchronously, so those pushes really do run in parallel. utils'
 * copy goes through a scratch branch whose secret scan takes about ten seconds
 * and is polled every five. The wave waits for the drift run afterwards from
 * five seconds, then backs off to ten, twenty and finally thirty, so a run that
 * goes green just after the last push is not left sitting for the rest of a
 * longer one, and a run that never goes green costs a couple of dozen
 * `gh run list` calls instead of one every five seconds for ten minutes.
 *
 * The module is importable: importing it only defines pnpmInstallCommand(),
 * which a unit test uses to pin the win32 spawn shape. The check itself runs
 * only when this file is the entry point.
 */

import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";

const EXIT_OK = 0;
const EXIT_MISMATCH = 1;
const EXIT_UNUSABLE = 2;

/**
 * The install that makes pnpm re-verify the lockfile, as the argv spawnSync
 * takes. Windows only ships `pnpm` as a `pnpm.cmd` shim, and Node refuses to
 * spawn a .cmd directly (EINVAL), so a shell is required there. A shell takes a
 * single command line and concatenates it without escaping, so the cache dir --
 * the one argument that can contain spaces -- is quoted for it explicitly, and
 * the argv handed to spawnSync stays empty so nothing is appended unquoted.
 * Exported so a unit test fails fast if this shape regresses.
 *
 * @param {{ platform: NodeJS.Platform, cacheDir: string }} options
 * @returns {{ command: string, args: string[], shell: boolean }} the bin, the
 *   argv to spawn it with, and whether Node needs a shell for it
 */
export function pnpmInstallCommand({ platform, cacheDir }) {
	const useShell = platform === "win32";
	const args = [
		"install",
		"--frozen-lockfile",
		"--lockfile-only",
		"--ignore-scripts",
		"--no-trust-lockfile",
		useShell ? `--config.cacheDir="${cacheDir}"` : `--config.cacheDir=${cacheDir}`,
	];
	return {
		command: useShell ? ["pnpm.cmd", ...args].join(" ") : "pnpm",
		args: useShell ? [] : args,
		shell: useShell,
	};
}

/**
 * The release-age window the workspace asks pnpm for, in minutes. pnpm 11 and
 * later default it to 1440, but an explicit `minimumReleaseAge: 0` switches the
 * policy off, and a pnpm older than 11 treats an absent setting as 0. Either
 * way pnpm rejects nothing and the comparison below passes vacuously, so the
 * gate requires the workspace file to state a positive window itself.
 * Exported so a unit test can cover those cases without spawning pnpm.
 *
 * @param {string} yaml contents of pnpm-workspace.yaml
 * @returns {{ ok: boolean, minutes: number, problem: string | null }} whether the
 *   window is positive, its value in minutes, and what is wrong when it is not
 */
export function releaseAgePolicy(yaml) {
	const line = yaml.split(/\r?\n/).find((raw) => /^minimumReleaseAge\s*:/.test(raw));
	if (line === undefined) {
		return { ok: false, minutes: 0, problem: "sets no minimumReleaseAge" };
	}
	const value = unquote(line.slice(line.indexOf(":") + 1).replace(/\s+#.*$/, "").trim());
	const minutes = Number(value);
	if (value === "") {
		return { ok: false, minutes: 0, problem: "sets minimumReleaseAge to an empty value" };
	}
	if (!Number.isFinite(minutes) || minutes <= 0) {
		return { ok: false, minutes: 0, problem: `sets minimumReleaseAge to \`${value}\`` };
	}
	return { ok: true, minutes, problem: null };
}

function main() {
	const repoDir = path.resolve(process.argv[2] ?? process.cwd());
	const workspaceFile = path.join(repoDir, "pnpm-workspace.yaml");
	const lockfile = path.join(repoDir, "pnpm-lock.yaml");
	const repoName = path.basename(repoDir);

	if (!existsSync(workspaceFile) || !existsSync(lockfile)) {
		console.error(
			`check-age-gate: ${repoName}: needs both pnpm-workspace.yaml and pnpm-lock.yaml`,
		);
		process.exit(EXIT_UNUSABLE);
	}

	const workspace = readFileSync(workspaceFile, "utf8");
	const policy = releaseAgePolicy(workspace);
	if (!policy.ok) {
		console.error(
			`check-age-gate: ${repoName}: pnpm-workspace.yaml ${policy.problem}; a positive minimumReleaseAge is required, otherwise pnpm rejects nothing and this gate passes vacuously`,
		);
		console.error("Set `minimumReleaseAge: 1440` (minutes) at the top level of pnpm-workspace.yaml.");
		process.exit(EXIT_UNUSABLE);
	}

	const entries = readExcludeEntries(workspace);
	const resolved = readResolvedVersions(readFileSync(lockfile, "utf8"));
	const gate = runGate(repoDir);

	if (gate.unusable) {
		console.error(`check-age-gate: ${repoName}: could not verify the lockfile`);
		console.error(indent(gate.output.trim().split("\n").slice(-8).join("\n"), "  "));
		process.exit(EXIT_UNUSABLE);
	}

	// --- compare what pnpm rejects against what the workspace file exempts ------

	const missing = new Map(); // package -> Set(version) rejected but not covered
	for (const { name, version, publishedAt } of gate.violations) {
		if (isCovered(name, version, entries)) {
			continue;
		}
		if (!missing.has(name)) {
			missing.set(name, new Map());
		}
		missing.get(name).set(version, publishedAt);
	}

	// An entry that names a version the lockfile no longer resolves is a leftover:
	// pnpm merges append-style edits into a union, and 11.5.2 appends a second
	// line entirely, so stale versions accumulate unless something removes them.
	const unresolved = []; // [{ name, version, raw }]
	for (const entry of entries) {
		if (entry.negated || entry.bare) {
			continue;
		}
		for (const version of entry.versions) {
			if (!resolved.has(entry.name, version)) {
				unresolved.push({ name: entry.name, version, raw: entry.raw });
			}
		}
	}

	if (missing.size === 0 && unresolved.length === 0) {
		console.log(
			`check-age-gate: ${repoName}: ok (every lockfile entry inside the release-age window is exempted, no stale exemptions)`,
		);
		process.exit(EXIT_OK);
	}

	// --- build the block that should be in pnpm-workspace.yaml ------------------

	const desired = new Map(); // package -> Set(version), in insertion order
	for (const entry of entries) {
		if (entry.negated || entry.bare) {
			continue;
		} // name/glob entries are intentional
		if (!desired.has(entry.name)) {
			desired.set(entry.name, new Set());
		}
		for (const version of entry.versions) {
			if (resolved.has(entry.name, version)) {
				desired.get(entry.name).add(version);
			}
		}
	}
	for (const [name, versions] of missing) {
		if (!desired.has(name)) {
			desired.set(name, new Set());
		}
		for (const version of versions.keys()) {
			desired.get(name).add(version);
		}
	}
	for (const [name, versions] of [...desired]) {
		if (versions.size === 0) {
			desired.delete(name);
		}
	}

	const keptBare = entries.filter((entry) => entry.bare || entry.negated);
	const lines = [];
	for (const entry of keptBare) {
		lines.push(entry.raw);
	}
	for (const [name, versions] of [...desired].sort(([a], [b]) => a.localeCompare(b))) {
		lines.push(`${name}@${[...versions].sort(compareVersions).join(" || ")}`);
	}

	const problems = [];
	if (missing.size > 0) {
		const count = [...missing.values()].reduce((sum, versions) => sum + versions.size, 0);
		problems.push(`${count} lockfile ${count === 1 ? "entry is" : "entries are"} inside the release-age window and not exempted`);
		for (const [name, versions] of missing) {
			for (const [version, publishedAt] of versions) {
				problems.push(`  ${name}@${version}  (published ${publishedAt})`);
			}
		}
	}
	if (unresolved.length > 0) {
		problems.push(
			`${unresolved.length} exemption ${unresolved.length === 1 ? "names a version" : "versions"} the lockfile no longer resolves`,
		);
		for (const { name, version } of unresolved) {
			problems.push(`  ${name}@${version}`);
		}
	}

	console.error(`check-age-gate: ${repoName}: ${problems.join("\n")}`);
	console.error("");
	console.error(
		"Write exactly this under `minimumReleaseAgeExclude:` in pnpm-workspace.yaml.",
	);
	console.error(
		"One entry per package: pnpm collapses several entries for the same package to",
	);
	console.error("the first one, so a second line for a package is ignored.");
	console.error("");
	const block = ["minimumReleaseAgeExclude:", ...lines.map((line) => `  - ${line}`)];
	console.error(block.join("\n"));
	if (lines.length === 0) {
		console.error("");
		console.error("(no exemptions are needed: remove the `minimumReleaseAgeExclude:` key)");
	}
	process.exit(EXIT_MISMATCH);
}

// --- helpers ---------------------------------------------------------------

function runGate(repoDir) {
	// pnpm records a passing verification in its metadata cache and then answers
	// "Already up to date" without checking the policies again -- `install` alone
	// in a warm repo never re-verifies (and --no-trust-lockfile does not override
	// that on 11.5.2). A throwaway cache dir makes every run a cold one, so the
	// gate is really evaluated instead of recalled.
	const cacheDir = mkdtempSync(path.join(tmpdir(), "check-age-gate-"));
	const { command, args, shell } = pnpmInstallCommand({
		platform: process.platform,
		cacheDir,
	});
	try {
		const result = spawnSync(command, args, {
			cwd: repoDir,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
			// Node only runs a .cmd shim through a shell (Windows; see above)
			shell,
			// a TTY-less pnpm prompts before destructive steps; CI mode does not
			env: { ...process.env, CI: "true" },
		});
		if (result.error) {
			return { unusable: true, output: String(result.error.message ?? result.error) };
		}

		const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
		const violations = [];
		const line
			= /^\s+(\S+) was published at (\S+?), within the minimumReleaseAge cutoff/gm;
		for (const match of output.matchAll(line)) {
			const at = match[1].lastIndexOf("@");
			if (at <= 0) {
				continue;
			}
			violations.push({
				name: match[1].slice(0, at),
				version: match[1].slice(at + 1),
				publishedAt: match[2],
			});
		}

		if (result.status === 0) {
			return { unusable: false, output, violations };
		}
		// a gate failure is expected here; anything else means we cannot judge
		if (violations.length > 0) {
			return { unusable: false, output, violations };
		}
		return { unusable: true, output };
	} finally {
		rmSync(cacheDir, { recursive: true, force: true });
	}
}

function readExcludeEntries(yaml) {
	const entries = [];
	let inBlock = false;
	for (const line of yaml.split(/\r?\n/)) {
		if (/^minimumReleaseAgeExclude\s*:/.test(line)) {
			inBlock = true;
			continue;
		}
		if (!inBlock) {
			continue;
		}
		if (line.trim() === "") {
			continue;
		}
		if (!/^\s/.test(line)) {
			inBlock = false;
			continue;
		}
		const item = line.trimStart();
		if (!item.startsWith("-")) {
			continue;
		}
		const value = item.slice(1).trim();
		if (value === "") {
			continue;
		}
		entries.push(parseEntry(unquote(value.replace(/\s+#.*$/, ""))));
	}
	return entries;
}

function parseEntry(raw) {
	if (raw.startsWith("!")) {
		return { raw, negated: true, name: raw.slice(1), bare: true, versions: [] };
	}
	const at = raw.lastIndexOf("@");
	const name = at > 0 ? raw.slice(0, at) : raw;
	const spec = at > 0 ? raw.slice(at + 1).trim() : "";
	const bare = spec === "" || spec === "*";
	const versions = bare
		? []
		: spec
				.split("||")
				.map((part) => part.trim())
				.filter(Boolean);
	return { raw, negated: false, name, bare, versions };
}

function isCovered(name, version, entries) {
	return entries.some((entry) => {
		if (entry.negated) {
			return false;
		}
		if (entry.name !== name) {
			return false;
		}
		if (entry.bare) {
			return true;
		} // a bare name exempts every version
		return entry.versions.some((part) => versionMatches(part, version));
	});
}

function versionMatches(pattern, version) {
	const cleaned = pattern.replace(/^[=v]/, "");
	if (!/[*?x]/.test(cleaned)) {
		return cleaned === version;
	}
	const source = cleaned
		.replace(/[.+^${}()|[\]\\]/g, "\\$&")
		.replace(/\*/g, "[^.]*")
		.replace(/\?/g, "[^.]")
		.replace(/(^|\.)x(?=\.|$)/g, "$1[^.]*");
	return new RegExp(`^${source}$`).test(version);
}

function readResolvedVersions(lock) {
	const byName = new Map();
	for (const line of lock.split(/\r?\n/)) {
		// Lockfile keys are `  name@version:` (optionally quoted, peers in parens).
		if (!line.startsWith("  ") || line.startsWith("   ")) {
			continue;
		}
		const key = line.slice(2).trim();
		if (!key.endsWith(":")) {
			continue;
		}
		const spec = unquote(key.slice(0, -1));
		const at = spec.indexOf("@", spec.startsWith("@") ? 1 : 0);
		if (at <= 0) {
			continue;
		}
		const name = spec.slice(0, at);
		const version = spec.slice(at + 1).split("(")[0]; // drop a peer-dependency suffix
		if (!byName.has(name)) {
			byName.set(name, new Set());
		}
		byName.get(name).add(version);
	}
	return {
		has: (name, version) => byName.get(name)?.has(version) ?? false,
	};
}

function compareVersions(a, b) {
	const left = a.split(/[.-]/);
	const right = b.split(/[.-]/);
	for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
		const x = Number(left[i] ?? 0);
		const y = Number(right[i] ?? 0);
		if (Number.isNaN(x) || Number.isNaN(y)) {
			const order = String(left[i] ?? "").localeCompare(String(right[i] ?? ""));
			if (order !== 0) {
				return order;
			}
			continue;
		}
		if (x !== y) {
			return x - y;
		}
	}
	return 0;
}

function unquote(value) {
	const trimmed = value.trim();
	if (
		(trimmed.startsWith("'") && trimmed.endsWith("'"))
		|| (trimmed.startsWith("\"") && trimmed.endsWith("\""))
	) {
		return trimmed.slice(1, -1);
	}
	return trimmed;
}

function indent(text, prefix) {
	return text
		.split("\n")
		.map((line) => `${prefix}${line}`)
		.join("\n");
}

// Importing this file (the unit test for pnpmInstallCommand) must not run the
// check: match the entry point by name rather than comparing resolved paths, so
// Windows drive letters, symlinks and `node scripts/...` from any cwd all agree.
const invokedDirectly = /check-age-gate\.mjs$/.test(process.argv[1] ?? "");

if (invokedDirectly) {
	main();
}
