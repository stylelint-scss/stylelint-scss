import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";

const COVERAGE_DIRECTORY = ".coverage";
const COVERAGE_OPTIONS = [
  "--experimental-test-coverage",
  "--test-coverage-include=src/**/*.js",
  "--test-coverage-exclude=src/**/__tests__/**",
  "--test-coverage-exclude=src/testUtils/**",
  "--test-coverage-branches=75",
  "--test-coverage-functions=75",
  "--test-coverage-lines=75",
  "--test-reporter=lcov",
  `--test-reporter-destination=${COVERAGE_DIRECTORY}/lcov.info`
];

/** @param {string} arg */
const isOption = arg => arg.startsWith("--");

const args = process.argv.slice(2);
const coverage = args.includes("--coverage");
const options = args.filter(arg => isOption(arg) && arg !== "--coverage");
const files = args.filter(arg => !isOption(arg));

if (coverage) mkdirSync(COVERAGE_DIRECTORY, { recursive: true });

/**
 * Node.js 20's `node --test` doesn't support globs.
 * Once it's dropped, use one instead and consider moving the rest of this script to `package.json`.
 *
 * @returns {Array<string>}
 */
function findTestFiles() {
  return readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter(file => /[\\/]__tests__[\\/][^\\/]+\.js$/.test(file))
    .map(file => path.join("src", file));
}

const { status } = spawnSync(
  process.execPath,
  [
    "--test",
    `--test-reporter=${import.meta.resolve("../src/testUtils/reporter.js")}`,
    "--test-reporter-destination=stdout",
    ...(coverage ? COVERAGE_OPTIONS : []),
    ...options,
    ...(files.length > 0 ? files : findTestFiles())
  ],
  { stdio: "inherit" }
);

process.exitCode = status ?? 1;
