import path from "node:path";
import process from "node:process";

/** @import { TestEvent } from "node:test/reporters" */

/**
 * Missing from `@types/node` 20.
 *
 * @typedef {object} TestSummary
 * @property {string} [file] Absent from the summary of the whole run.
 * @property {boolean} success
 * @property {{ tests: number }} counts
 */

/** @typedef {TestEvent | { type: "test:summary", data: TestSummary }} ReporterEvent */

const FRAMES_SHOWN = 3;

/**
 * Prints one line per file, then recaps every failure with its suite names,
 * which is where `testRule` puts the rule, config and code under test.
 *
 * @param {AsyncIterable<ReporterEvent>} source
 * @returns {AsyncGenerator<string>}
 */
export default async function* reporter(source) {
  /** @type {Array<string>} */
  const names = [];
  /** @type {Array<string>} */
  const failures = [];

  for await (const { type, data } of source) {
    switch (type) {
      case "test:start":
        names.length = data.nesting;
        names[data.nesting] = data.name;
        break;
      case "test:fail": {
        const { error } = data.details;

        // The failing subtest reports itself.
        if ("failureType" in error && error.failureType === "subtestsFailed") {
          break;
        }

        // A file that throws while loading has no summary; its error went to stderr.
        if (data.nesting === 0 && path.resolve(data.name) === data.file) {
          const line = `✖ ${path.relative("", data.file)} (did not run)`;

          failures.push(line);
          yield `${line}\n`;
          break;
        }

        const breadcrumbs = names.slice(0, data.nesting + 1).join(" › ");

        failures.push(`  ${breadcrumbs}\n${indent(describeError(error))}`);
        break;
      }
      // Once per file, then once for the run.
      case "test:summary":
        if (data.file) {
          yield `${data.success ? "✔" : "✖"} ${path.relative("", data.file)} (${data.counts.tests} tests)\n`;
        } else {
          yield* flush(failures);
        }

        break;
      case "test:diagnostic":
        yield `ℹ ${data.message}\n`;
        break;
      case "test:coverage": {
        const { totals } = data.summary;

        yield `ℹ coverage: lines ${totals.coveredLinePercent.toFixed(2)}%, branches ${totals.coveredBranchPercent.toFixed(2)}%, functions ${totals.coveredFunctionPercent.toFixed(2)}%\n`;
        break;
      }
      case "test:stderr":
      case "test:stdout":
        yield data.message;
        break;
    }
  }

  // Node.js 20 doesn't emit `test:summary`.
  yield* flush(failures);
}

/**
 * Prints the failures and empties the list.
 *
 * @param {Array<string>} failures
 * @returns {Generator<string>}
 */
function* flush(failures) {
  if (failures.length === 0) return;

  yield `\n✖ failing tests:\n\n${failures.join("\n\n")}\n`;
  failures.length = 0;
}

/**
 * @param {Error} error The runner's wrapper; the thrown error is its `cause`.
 * @returns {string}
 */
function describeError(error) {
  const cause = error.cause instanceof Error ? error.cause : error;
  const frames = (cause.stack ?? "")
    .split("\n")
    .filter(
      line =>
        /^\s+at /.test(line) &&
        line.includes(process.cwd()) &&
        !line.includes("node_modules")
    )
    .slice(0, FRAMES_SHOWN)
    .map(line => line.trim());

  return [`${cause.name}: ${cause.message}`, ...frames].join("\n");
}

/**
 * @param {string} text
 * @returns {string}
 */
function indent(text) {
  return text.replace(/^/gm, "    ");
}
