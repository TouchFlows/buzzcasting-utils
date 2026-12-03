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
 *
 * Exit codes:
 *   0  no workflow passes a version to pnpm/action-setup (--copies: every copy
 *      matches the canonical file)
 *   1  a workflow passes `version:` to pnpm/action-setup (--copies: a copy has
 *      drifted from the canonical file)
 *   2  the check could not run (no package.json, no pnpm packageManager, or
 *      --copies could not fetch the canonical file: an unverified copy is not
 *      a passing copy)
 *
 * This file is copied into every pnpm repo; buzzcasting-storage/scripts holds
 * the canonical version. `--copies` fetches the canonical files over https
 * (storage is public, so no token is needed) and fails when a copy differs,
 * which is how a copy that was edited in place, or one a rollout missed, gets
 * caught instead of running quietly out of step. It compares this script
 * byte-for-byte, and scripts/check-age-gate.mjs with that script's unit test on
 * their code tokens: each repo's eslint formats those two differently, so a
 * byte comparison would call every copy drifted.
 *
 * The parsing helpers are exported so the unit test can hold them directly; the
 * check only runs when this file is the entry point.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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

// Copied into every pnpm repo. This script stays byte-identical everywhere, so
// it compares with scriptDigest; the age gate and its unit test follow each
// repo's eslint formatting (quotes, semicolons, arrow parens), so they compare
// on tokens with sourceDigest.
const SHARED_FILES = [
	{ path: "scripts/check-pnpm-pin.mjs", digest: scriptDigest },
	{ path: "scripts/check-age-gate.mjs", digest: sourceDigest },
];

// The age gate's unit test has two shapes: the consumers run
// scripts/check-age-gate.unit.mjs, storage and utils run
// test/check-age-gate.test.ts. Whichever this repo carries is compared against
// storage's copy of that same path.
const TEST_FILES = ["scripts/check-age-gate.unit.mjs", "test/check-age-gate.test.ts"];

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

/**
 * A digest of the code alone: comments, whitespace, quote style, semicolons,
 * trailing commas and redundant arrow-parameter parens are all dropped first, so
 * the same logic hashes the same after any repo's eslint has reformatted it.
 *
 * The age gate and its unit test are copied into every pnpm repo and formatted
 * by each repo's own config, so scriptDigest would report every copy as drifted.
 * A changed identifier, literal, operator or argument still changes this digest,
 * which is what drift means here.
 *
 * @param {string} text
 * @returns {string} sha256 of the normalized token stream, as hex
 */
export function sourceDigest(text) {
	const tokens = tokenize(text);
	const kept = [];
	for (let i = 0; i < tokens.length; i += 1) {
		if (tokens[i] === ";") {
			continue;
		}
		// a trailing comma is formatting; a comma between two values is not
		if (tokens[i] === "," && ["}", "]", ")"].includes(tokens[i + 1])) {
			continue;
		}
		kept.push(tokens[i]);
	}
	return createHash("sha256")
		.update(normalizeArrowParens(kept).join(" "))
		.digest("hex");
}

/**
 * The source split into string values, identifiers, numbers and punctuation,
 * with comments and whitespace removed. Strings keep their decoded value, so
 * `'a\'b'` and `"a'b"` are the same token.
 *
 * @param {string} text
 * @returns {string[]} the token stream, in source order
 */
function tokenize(text) {
	const tokens = [];
	let i = text.startsWith("#!") ? (text.indexOf("\n") + 1 || text.length) : 0;
	while (i < text.length) {
		const next = lexOne(text, i, tokens);
		i = next > i ? next : i + 1;
	}
	return tokens;
}

/**
 * Consume one token at `i`, pushing it, and return the index after it.
 * Whitespace and comments are skipped first, so a caller can loop on it.
 *
 * @param {string} text
 * @param {number} i
 * @param {string[]} tokens
 * @returns {number} the index after the token
 */
function lexOne(text, i, tokens) {
	while (i < text.length) {
		const ch = text[i];
		if (/\s/.test(ch)) {
			i += 1;
			continue;
		}
		if (ch === "/" && text[i + 1] === "/") {
			const end = text.indexOf("\n", i);
			i = end === -1 ? text.length : end;
			continue;
		}
		if (ch === "/" && text[i + 1] === "*") {
			const end = text.indexOf("*/", i + 2);
			i = end === -1 ? text.length : end + 2;
			continue;
		}
		if (ch === "'" || ch === "\"") {
			const { value, next } = readQuoted(text, i);
			tokens.push(JSON.stringify(value));
			return next;
		}
		if (ch === "`") {
			return readTemplate(text, i, tokens);
		}
		if (/[A-Z_$]/i.test(ch)) {
			let end = i + 1;
			while (end < text.length && /[\w$]/.test(text[end])) {
				end += 1;
			}
			tokens.push(text.slice(i, end));
			return end;
		}
		if (/\d/.test(ch)) {
			let end = i + 1;
			while (end < text.length && /[\w.]/.test(text[end])) {
				end += 1;
			}
			tokens.push(text.slice(i, end));
			return end;
		}
		tokens.push(ch);
		return i + 1;
	}
	return i;
}

function readQuoted(text, start) {
	const quote = text[start];
	const escapes = { 0: "\0", b: "\b", f: "\f", n: "\n", r: "\r", t: "\t", v: "\v" };
	let value = "";
	let i = start + 1;
	while (i < text.length) {
		const ch = text[i];
		if (ch === "\\") {
			value += escapes[text[i + 1]] ?? text[i + 1];
			i += 2;
			continue;
		}
		if (ch === quote) {
			return { value, next: i + 1 };
		}
		value += ch;
		i += 1;
	}
	return { value, next: text.length };
}

// A template literal becomes its literal chunks plus the tokens of each
// `${...}` expression, so a string inside an interpolation compares like any
// other code instead of keeping whichever quote style the repo's eslint picked.
function readTemplate(text, start, tokens) {
	let chunk = "";
	let i = start + 1;
	while (i < text.length) {
		if (text[i] === "\\") {
			chunk += text.slice(i, i + 2);
			i += 2;
			continue;
		}
		if (text[i] === "`") {
			tokens.push(JSON.stringify(chunk));
			return i + 1;
		}
		if (text[i] === "$" && text[i + 1] === "{") {
			tokens.push(JSON.stringify(chunk));
			tokens.push("${");
			chunk = "";
			i = lexInterpolation(text, i + 2, tokens);
			continue;
		}
		chunk += text[i];
		i += 1;
	}
	tokens.push(JSON.stringify(chunk));
	return text.length;
}

// Lex one `${...}` expression up to its matching closing brace, which stays in
// the stream as the interpolation's closing brace.
function lexInterpolation(text, start, tokens) {
	let depth = 0;
	let i = start;
	while (i < text.length) {
		const before = tokens.length;
		i = lexOne(text, i, tokens);
		for (let k = before; k < tokens.length; k += 1) {
			if (tokens[k] === "{") {
				depth += 1;
			}
		}
		if (tokens.length > before && tokens.at(-1) === "}") {
			if (depth === 0) {
				return i;
			}
			depth -= 1;
		}
	}
	return text.length;
}

function normalizeArrowParens(tokens) {
	const out = [];
	for (let i = 0; i < tokens.length; i += 1) {
		if (
			tokens[i] === "("
			&& /^[A-Z_$][\w$]*$/i.test(tokens[i + 1] ?? "")
			&& tokens[i + 2] === ")"
			// `=>` is two punctuation tokens here
			&& tokens[i + 3] === "="
			&& tokens[i + 4] === ">"
		) {
			out.push(tokens[i + 1], "=", ">");
			i += 4;
			continue;
		}
		out.push(tokens[i]);
	}
	return out;
}

async function checkCopies() {
	const self = fileURLToPath(import.meta.url);
	const repoDir = path.resolve(path.dirname(self), "..");
	const repoName = path.basename(repoDir);

	const files = [...SHARED_FILES];
	const tests = TEST_FILES.filter((file) => existsSync(path.join(repoDir, file)));
	if (tests.length === 0) {
		console.error(`check-pnpm-pin: ${repoName}: has neither ${TEST_FILES.join(" nor ")}`);
		console.error("the age gate's unit test was not compared, so the check fails");
		process.exit(EXIT_UNUSABLE);
	}
	for (const file of tests) {
		files.push({ path: file, digest: sourceDigest });
	}

	const results = [];
	for (const file of files) {
		const mine = file.digest(readFileSync(path.join(repoDir, file.path), "utf8"));
		let canonical = null;
		let lastError = null;
		for (let attempt = 1; attempt <= 3; attempt += 1) {
			try {
				canonical = file.digest(await fetchCanonical(canonicalApi(file.path)));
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
				`check-pnpm-pin: ${repoName}: could not fetch ${canonicalUrl(file.path)} (${lastError?.message ?? "no response"})`,
			);
			console.error(
				`  ${file.path} was not compared with the canonical file, so the check fails`,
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
		console.error(`  here            ${mine.slice(0, 12)}  ${file.path}`);
		console.error(`  canonical       ${canonical.slice(0, 12)}  ${canonicalUrl(file.path)}`);
	}
	console.error("");
	console.error("Copy buzzcasting-storage's version of each file over this one;");
	console.error("the canonical copies are the only place the logic is edited.");
	process.exit(EXIT_MISMATCH);
}

// CHECK_PNPM_PIN_API overrides every fetch in the unit test, which points it at
// a dead port to hold the "cannot fetch" behaviour.
function canonicalApi(canonicalPath) {
	const url = `https://api.github.com/repos/${CANONICAL_REPO}/contents/${canonicalPath}?ref=main`;
	return process.env.CHECK_PNPM_PIN_API ?? url;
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
	if (process.argv.includes("--copies")) {
		await checkCopies();
	} else {
		main();
	}
}
