#!/usr/bin/env node
/**
 * check-pnpm-pin.mjs - keep the pnpm version in one place: package.json.
 *
 * `pnpm/action-setup` takes the pnpm version from `package.json`'s
 * `packageManager` field. A workflow that also passes `version:` duplicates
 * that, and when the two disagree the action refuses to run at all:
 *
 *     Error: Multiple versions of pnpm specified:
 *       - version 11.5.2 in the GitHub Action config with the key "version"
 *       - version pnpm@12.15.0 in the package.json with the key "packageManager"
 *
 * That happens inside the setup step, before any build or test runs, so bumping
 * `packageManager` turns every workflow in the repo red without touching a line
 * of code -- and the message never mentions the workflow file, so the cause is
 * easy to miss. Even a pin that currently matches invites that failure on the
 * next bump, so this exits 1 on any `version:` passed to the action and names
 * each offending step.
 *
 * A workflow with no `version:` key is the only accepted shape.
 *
 * Usage:
 *   node scripts/check-pnpm-pin.mjs [repoDir]     the pin rule above
 *   node scripts/check-pnpm-pin.mjs --copies      this repo's copies against the canonical ones
 *   node scripts/check-pnpm-pin.mjs --sync        write the canonical copies over this repo's
 *
 * Exit codes:
 *   0  no workflow passes a version to pnpm/action-setup, every workflow that
 *      runs the copy check does so before the setup step and with a token, and
 *      (--copies) every copy matches the canonical file
 *   1  a workflow passes `version:` to pnpm/action-setup; no workflow runs the
 *      copy check, or it runs after pnpm/action-setup, or without a token
 *      (--copies: a copy has drifted from the canonical file)
 *   2  the check could not run (no package.json, no pnpm packageManager, or
 *      --copies could not fetch the canonical file: an unverified copy is not
 *      a passing copy)
 *
 * This file is copied into every pnpm repo; buzzcasting-storage/scripts holds
 * the canonical version. `--copies` fetches the canonical files over https
 * (storage is public, so no token is needed) and fails when a copy differs,
 * which is how a copy that was edited in place, or one a rollout missed, gets
 * caught instead of running quietly out of step. Every copy is compared
 * byte-for-byte, which is why each repo's eslint ignores the shared scripts:
 * a formatter would make identical code look different.
 *
 * `node scripts/rollout-copies.mjs` is what runs that `--sync` in each sibling
 * and pushes it, so a shared file is edited here once and carried across by one
 * command. `backup` follows buzzcasting-app's commit instead of making its own.
 *
 * The `Copies drift` run on storage's main is what proves the copies actually
 * landed, and a wave waits for that run before it reports success.
 *
 * Usage: --copies [repoDir] checks that repo (default: this one), and --sync
 * [repoDir] writes the canonical files over that repo's copies, so fixing drift
 * is one command rather than copying three files into six repositories by hand.
 * --sync exits 1 when it wrote something, so a CI step can tell a red run to run
 * it. It refuses to run in buzzcasting-storage itself: the canonical files are
 * edited there, and syncing would overwrite those edits with the published ones.
 *
 * CHECK_PNPM_PIN_CANONICAL_DIR points at a local directory of canonical files
 * instead of fetching them, which is how the drift and sync paths are tested.
 *
 * The parsing helpers are exported so the unit test can hold them directly; the
 * check only runs when this file is the entry point.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const EXIT_OK = 0;
const EXIT_MISMATCH = 1;
const EXIT_UNUSABLE = 2;

// Displayed to a human, so it is built with forward slashes on every platform:
// path.join would print a Windows checkout's `.github\\workflows\\test.yml`.
const WORKFLOW_PREFIX = ".github/workflows";
const WORKFLOW_DIR = path.join(".github", "workflows");

// buzzcasting-storage is public, so every copy can fetch the canonical files
// and fail when it has drifted from what this repo runs. The contents API is
// used rather than raw.githubusercontent because that one is served through a
// CDN that keeps serving the previous main for minutes -- right after a rollout
// it would report every copy as drifted.
const CANONICAL_REPO = "TouchFlows/buzzcasting-storage";

// What the copy step has to pass. secrets is empty in a fork pull request, so
// secrets.GITHUB_TOKEN leaves the step anonymous there; github.token is present
// in both cases, read-only, which is all reading a public repo needs.
const COPY_TOKEN = "$" + "{{ github.token }}";

// Copied into every pnpm repo, byte-for-byte. Each repo's eslint ignores them,
// so no formatter rewrites a copy and a byte digest is enough. Exported because
// the sibling check and both tests read this same list: a second copy would
// drift from this one and quietly stop comparing a file.
export const SHARED_FILES = [
	"scripts/check-pnpm-pin.mjs",
	"scripts/check-age-gate.mjs",
	"scripts/check-age-gate.unit.mjs",
];

/**
 * The pnpm version `package.json` pins, or null when it pins none.
 *
 * @param {string} packageJsonText
 * @returns {string | null} the pinned version, or null when the field is absent
 *   or does not pin pnpm
 */
export function packageManagerVersion(packageJsonText) {
	const { packageManager } = JSON.parse(packageJsonText);
	if (typeof packageManager !== "string") {
		return null;
	}
	const match = /^pnpm@(\S+)$/.exec(packageManager.trim());
	return match ? match[1] : null;
}

/**
 * Every `version:` a workflow passes to a `pnpm/action-setup` step.
 *
 * Scanned by indentation rather than with a YAML parser: the repos carry no
 * yaml dependency to import here, and the shape is one step with a `with:`
 * block. A `version:` belonging to a sibling step or another action sits at the
 * same or shallower indentation and is skipped.
 *
 * @param {string} workflowText
 * @returns {{ line: number, version: string, raw: string }[]} one entry per
 *   `version:` passed to the action: its 1-based line number, the compared
 *   version, and the value as written
 */
export function pinnedVersions(workflowText) {
	const pins = [];
	const lines = workflowText.split(/\r?\n/);
	for (let i = 0; i < lines.length; i += 1) {
		const uses = /^(\s*)(?:-\s+)?uses:\s*["']?pnpm\/action-setup\b/.exec(lines[i]);
		if (!uses) {
			continue;
		}
		// The step's own indentation, so the whole mapping item (its `with:` and
		// everything under it) counts as inside the step. A `- uses:` line is
		// already at the step indent; a `uses:` line belongs to a step whose dash
		// sits two columns to its left, next to a `- name:` sibling.
		const leading = uses[1].length;
		const stepIndent = /^\s*-\s+/.test(lines[i]) ? leading : Math.max(leading - 2, 0);
		for (let j = i + 1; j < lines.length; j += 1) {
			const line = lines[j];
			if (line.trim() === "") {
				continue;
			}
			if (/^\s*/.exec(line)[0].length <= stepIndent) {
				break;
			}
			// The value may carry a trailing comment, which normalizePin strips.
			const version = /^\s*version:[ \t]+(\S[^\n]*)$/.exec(line);
			if (version) {
				pins.push({ line: j + 1, raw: version[1], version: normalizePin(version[1]) });
			}
		}
	}
	return pins;
}

/**
 * The step that runs the copy check, and whether it passes a token.
 *
 * The check only guards a copy if its own step runs, so the step is held to
 * three things the workflow text can prove: some workflow runs it, it passes
 * the token a fork pull request also receives, and in a workflow that also runs
 * `pnpm/action-setup` it sits first, so its failure arrives before the setup's.
 *
 * A workflow that sets up pnpm without running the check is deliberately
 * allowed -- storage's release.yml is one. A `version:` there is already read by
 * the pin rule from the workflow that does run the check, so it fails the push
 * long before a tag is built, and a second fetch on every tag buys nothing.
 *
 * @param {string} workflowText
 * @returns {{ line: number, token: string | null } | null} the 1-based line of
 *   the step's `run:` and the `GITHUB_TOKEN` value inside that step (null when
 *   it passes none), or null when this workflow does not run the check
 */
export function copyStep(workflowText) {
	const lines = workflowText.split(/\r?\n/);
	for (let i = 0; i < lines.length; i += 1) {
		const run = /^([ \t]*)(?:-[ \t]+)?run:/.exec(lines[i]);
		const command = run === null ? "" : lines[i].slice(run[0].length);
		if (run === null || !/check-pnpm-pin\.mjs\b/.test(command) || !/--copies\b/.test(command)) {
			continue;
		}
		const leading = run[1].length;
		const stepIndent = /^\s*-\s+/.test(lines[i]) ? leading : Math.max(leading - 2, 0);
		let token = null;
		for (let j = i + 1; j < lines.length; j += 1) {
			const line = lines[j];
			if (line.trim() === "") {
				continue;
			}
			if (/^\s*/.exec(line)[0].length <= stepIndent) {
				break;
			}
			const found = /^\s*GITHUB_TOKEN:[ \t]*(\S.*)$/.exec(line);
			if (found) {
				token = found[1].trim();
			}
		}
		return { line: i + 1, token };
	}
	return null;
}

/**
 * The 1-based line `pnpm/action-setup` is used on, or null when it is not.
 *
 * @param {string} workflowText
 * @returns {number | null} the 1-based line, or null when the action is not used
 */
function actionSetupLine(workflowText) {
	const index = workflowText
		.split(/\r?\n/)
		.findIndex((line) => /^\s*(?:-[ \t]+)?uses:\s*["']?pnpm\/action-setup\b/.test(line));
	return index === -1 ? null : index + 1;
}

function normalizePin(value) {
	const unquoted = value
		.replace(/\s+#.*$/, "")
		.trim()
		.replace(/^(["'])(.*)\1$/, "$2")
		.trim();
	return unquoted.replace(/^pnpm@/, "");
}

function main() {
	const repoDir = path.resolve(process.argv[2] ?? process.cwd());
	const packageJson = path.join(repoDir, "package.json");
	const repoName = path.basename(repoDir);

	if (!existsSync(packageJson)) {
		console.error(`check-pnpm-pin: ${repoName}: needs a package.json`);
		process.exit(EXIT_UNUSABLE);
	}

	const expected = packageManagerVersion(readFileSync(packageJson, "utf8"));
	if (expected === null) {
		console.error(
			`check-pnpm-pin: ${repoName}: package.json sets no pnpm packageManager version to compare against`,
		);
		process.exit(EXIT_UNUSABLE);
	}

	const workflowDir = path.join(repoDir, WORKFLOW_DIR);
	if (!existsSync(workflowDir)) {
		console.log(`check-pnpm-pin: ${repoName}: ok (no workflows to check)`);
		process.exit(EXIT_OK);
	}

	const pins = [];
	const problems = [];
	let checked = 0;
	let copies = 0;
	for (const name of readdirSync(workflowDir).sort()) {
		if (!/\.ya?ml$/.test(name)) {
			continue;
		}
		checked += 1;
		const text = readFileSync(path.join(workflowDir, name), "utf8");
		for (const pin of pinnedVersions(text)) {
			pins.push({ name, ...pin });
		}
		const step = copyStep(text);
		if (step === null) {
			continue;
		}
		copies += 1;
		if (step.token === null) {
			problems.push({
				name,
				line: step.line,
				message:
					"the --copies step passes no GITHUB_TOKEN, so a fork pull request runs it anonymously and the anonymous limit answers 403",
			});
		} else if (step.token !== COPY_TOKEN) {
			problems.push({
				name,
				line: step.line,
				message: `the --copies step passes ${step.token} as GITHUB_TOKEN, which a fork pull request does not get; it has to be ${COPY_TOKEN}`,
			});
		}
		const setup = actionSetupLine(text);
		if (setup !== null && setup < step.line) {
			problems.push({
				name,
				line: step.line,
				message: `the --copies step sits after pnpm/action-setup on line ${setup}, so a bad pin fails from the setup instead`,
			});
		}
	}

	if (copies === 0) {
		problems.push({
			name: null,
			line: null,
			message:
				"no workflow runs `node scripts/check-pnpm-pin.mjs --copies`, so nothing compares this repo's copies",
		});
	}

	if (problems.length > 0) {
		console.error(
			`check-pnpm-pin: ${repoName}: ${problems.length} ${problems.length === 1 ? "workflow problem" : "workflow problems"}`,
		);
		for (const { name, line, message } of problems) {
			const where = name === null ? "every workflow" : `${WORKFLOW_PREFIX}/${name}:${line}`;
			console.error(`  ${where}  ${message}`);
		}
		console.error("");
		console.error("The copy check only guards a copy if its own step runs: put it in a");
		console.error("workflow, before pnpm/action-setup, and with");
		console.error("`GITHUB_TOKEN: $" + "{{ github.token }}` -- a fork pull request gets no");
		console.error("secrets, and an empty token leaves the step anonymous.");
		process.exit(EXIT_MISMATCH);
	}

	if (pins.length === 0) {
		console.log(
			`check-pnpm-pin: ${repoName}: ok (${checked} ${checked === 1 ? "workflow passes" : "workflows pass"} no version, so the action reads pnpm@${expected})`,
		);
		process.exit(EXIT_OK);
	}

	console.error(
		`check-pnpm-pin: ${repoName}: ${pins.length} pnpm/action-setup ${pins.length === 1 ? "step passes" : "steps pass"} a version`,
	);
	for (const { name, line, raw } of pins) {
		console.error(`  ${WORKFLOW_PREFIX}/${name}:${line}  version: ${raw}`);
	}
	console.error("");
	console.error(
		"pnpm/action-setup takes its version from package.json's packageManager, so a",
	);
	console.error(
		"pinned `version:` duplicates it, and when the two disagree the setup step",
	);
	console.error(
		"fails before any build or test. Delete the `version:` key (and the `with:`",
	);
	console.error(
		`block when it holds nothing else); package.json pins pnpm@${expected}.`,
	);
	process.exit(EXIT_MISMATCH);
}

/**
 * Hash of a script's text, insensitive to line endings and a trailing newline,
 * so a Windows checkout that rewrote CRLF still counts as the same copy.
 *
 * @param {string} text
 * @returns {string} bytes of the normalized text, as hex
 */
export function scriptDigest(text) {
	return createHash("sha256")
		.update(text.replace(/\r\n/g, "\n").trimEnd())
		.digest("hex");
}

async function checkCopies() {
	const self = fileURLToPath(import.meta.url);
	// the repo can follow --copies, so take the first argument that is not a flag
	const arg = process.argv.slice(2).find((value) => !value.startsWith("--"));
	const repoDir = arg ? path.resolve(arg) : path.resolve(path.dirname(self), "..");
	const repoName = path.basename(repoDir);

	const missing = SHARED_FILES.filter((file) => !existsSync(path.join(repoDir, file)));
	if (missing.length > 0) {
		for (const file of missing) {
			console.error(`check-pnpm-pin: ${repoName}: has no ${file}`);
		}
		console.error("a copy that is missing was not compared, so the check fails");
		process.exit(EXIT_UNUSABLE);
	}

	const results = [];
	for (const file of SHARED_FILES) {
		const mine = scriptDigest(readFileSync(path.join(repoDir, file), "utf8"));
		let canonical = null;
		let lastError = null;
		for (let attempt = 1; attempt <= 3; attempt += 1) {
			try {
				canonical = scriptDigest(await readCanonical(file));
				lastError = null;
			} catch (error) {
				canonical = null;
				lastError = error;
			}
			if (canonical === mine) {
				break;
			}
			// The fetch can fail on a blip, and for a few seconds after a push the
			// contents API can still answer with the previous main, which would read
			// as drift on the repo that just pushed. Both survive further attempts,
			// but a refused connection gets a short wait instead of the full window.
			if (attempt < 3) {
				await new Promise((resolve) => setTimeout(resolve, lastError ? 250 : 2_000));
			}
		}
		results.push({ file, mine, canonical, lastError });
	}

	// A copy nobody compared is not a copy that matches: fail rather than report
	// a check that did not happen. CI passes GITHUB_TOKEN so this stays reachable
	// instead of hitting the anonymous rate limit.
	const unverified = results.filter((result) => result.canonical === null);
	if (unverified.length > 0) {
		for (const { file, lastError } of unverified) {
			console.error(
				`check-pnpm-pin: ${repoName}: could not fetch ${canonicalUrl(file)} (${lastError?.message ?? "no response"})`,
			);
			console.error(
				`  ${file} was not compared with the canonical file, so the check fails`,
			);
		}
		process.exit(EXIT_UNUSABLE);
	}

	const drifted = results.filter((result) => result.canonical !== result.mine);
	if (drifted.length === 0) {
		console.log(
			`check-pnpm-pin: ${repoName}: ok (${results.length} ${results.length === 1 ? "copy matches" : "copies match"} buzzcasting-storage@main)`,
		);
		process.exit(EXIT_OK);
	}

	console.error(
		`check-pnpm-pin: ${repoName}: ${drifted.length} ${drifted.length === 1 ? "copy has" : "copies have"} drifted from the canonical files`,
	);
	for (const { file, mine, canonical } of drifted) {
		console.error(`  here            ${mine.slice(0, 12)}  ${file}`);
		console.error(`  canonical       ${canonical.slice(0, 12)}  ${canonicalUrl(file)}`);
	}
	console.error("");
	console.error("Run `node scripts/check-pnpm-pin.mjs --sync` here to write the canonical copies");
	console.error("over this one; they are the only place the logic is edited.");
	process.exit(EXIT_MISMATCH);
}

// Writing the canonical copies over a repo's, for --sync.
async function syncCopies() {
	const self = fileURLToPath(import.meta.url);
	// the repo can follow --sync, so take the first argument that is not a flag
	const arg = process.argv.slice(2).find((value) => !value.startsWith("--"));
	const repoDir = arg ? path.resolve(arg) : path.resolve(path.dirname(self), "..");
	const repoName = path.basename(repoDir);

	if (repoName === CANONICAL_REPO.split("/")[1]) {
		console.error(`check-pnpm-pin: ${repoName} holds the canonical files; edit them there and sync the copies`);
		process.exit(EXIT_UNUSABLE);
	}

	let updated = 0;
	for (const file of SHARED_FILES) {
		let canonical;
		try {
			canonical = await readCanonical(file);
		} catch (error) {
			console.error(`check-pnpm-pin: ${repoName}: could not fetch ${canonicalUrl(file)} (${error?.message ?? "no response"})`);
			console.error(`  ${file} was not written, so the sync is incomplete`);
			console.error("  set GITHUB_TOKEN (any token reads the public canonical repo) and retry");
			process.exit(EXIT_UNUSABLE);
		}
		const local = path.join(repoDir, file);
		if (existsSync(local) && readFileSync(local, "utf8") === canonical) {
			continue;
		}
		mkdirSync(path.dirname(local), { recursive: true });
		writeFileSync(local, canonical);
		console.log(`check-pnpm-pin: ${repoName}: updated ${file}`);
		updated += 1;
	}

	if (updated === 0) {
		console.log(`check-pnpm-pin: ${repoName}: already has the canonical files`);
		process.exit(EXIT_OK);
	}
	console.error(`check-pnpm-pin: ${repoName}: wrote ${updated} ${updated === 1 ? "file" : "files"}; review and commit them`);
	// 1, not 0: a CI step that ran --sync to repair a repo has to notice.
	process.exit(EXIT_MISMATCH);
}

// CHECK_PNPM_PIN_CANONICAL_DIR answers from a local directory instead of the
// API, so the drift path can be tested without the network.
async function readCanonical(canonicalPath) {
	const dir = process.env.CHECK_PNPM_PIN_CANONICAL_DIR;
	if (dir) {
		return readFileSync(path.join(dir, canonicalPath), "utf8");
	}
	return fetchCanonical(canonicalApi(canonicalPath));
}

function canonicalApi(canonicalPath) {
	return `https://api.github.com/repos/${CANONICAL_REPO}/contents/${canonicalPath}?ref=main`;
}

function canonicalUrl(canonicalPath) {
	return `https://github.com/${CANONICAL_REPO}/blob/main/${canonicalPath}`;
}

// A token lifts the anonymous rate limit; any token can read a public repo, and
// CI passes the job's own.
async function fetchCanonical(url) {
	const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
	const response = await fetch(url, {
		signal: AbortSignal.timeout(10_000),
		headers: {
			"accept": "application/vnd.github.raw",
			"user-agent": "check-pnpm-pin",
			...(token ? { authorization: `Bearer ${token}` } : {}),
		},
	});
	if (!response.ok) {
		throw new Error(`${response.status} ${response.statusText}`);
	}
	return response.text();
}

// Importing this file (the unit test) must not run the check: match the entry
// point by name rather than by resolved path, so symlinks and `node scripts/…`
// from any cwd all agree.
const invokedDirectly = /check-pnpm-pin\.mjs$/.test(process.argv[1] ?? "");

if (invokedDirectly) {
	if (process.argv.includes("--sync")) {
		await syncCopies();
	} else if (process.argv.includes("--copies")) {
		await checkCopies();
	} else {
		main();
	}
}
