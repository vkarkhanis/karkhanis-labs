import { resolve } from 'node:path';
import { findProblems } from '../src/check.ts';

const problems = await findProblems(resolve(import.meta.dirname, '../..'));
if (problems.length > 0) {
  process.stderr.write(`${problems.join('\n')}\n\nFix these ${problems.length} problems.\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('Every algorithm has all its parts.\n');
}
