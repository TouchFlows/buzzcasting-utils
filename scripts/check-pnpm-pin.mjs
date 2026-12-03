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
 *   node scripts/check-pnpm-pin.mjs [repoDir]
 *
 * Exit codes:
 *   0  no workflow pins a version, or every pin matches packageManager
 *   1  a workflow passes `version:` to pnpm/action-setup
 *   2  the check could not run (no package.json, no pnpm packageManager)
 *
 * This file is copied into every pnpm repo; buzzcasting-storage/scripts holds
 * the canonical version. Keep the copies in step.
 *
 * The parsing helpers are exported so the unit test can hold them directly; the
 * check only runs when this file is the entry point.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const EXIT_OK = 0;
const EXIT_MISMATCH = 1;
const EXIT_UNUSABLE = 2;

// Displayed to a human, so it is built with forward slashes on every platform:
// path.join would print a Windows checkout's `.github\\workflows\\test.yml`.
const WORKFLOW_PREFIX = ".github/workflows";
const WORKFLOW_DIR = path.join(".github", "workflows");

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
	let checked = 0;
	for (const name of readdirSync(workflowDir).sort()) {
		if (!/\.ya?ml$/.test(name)) {
			continue;
		}
		checked += 1;
		for (const pin of pinnedVersions(readFileSync(path.join(workflowDir, name), "utf8"))) {
			pins.push({ name, ...pin });
		}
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

// Importing this file (the unit test) must not run the check: match the entry
// point by name rather than by resolved path, so symlinks and `node scripts/…`
// from any cwd all agree.
const invokedDirectly = /check-pnpm-pin\.mjs$/.test(process.argv[1] ?? "");

if (invokedDirectly) {
	main();
}
