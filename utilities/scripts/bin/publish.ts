import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';
import { findReleaseProblems, planRelease } from '../src/release.ts';

/** Asks a question. The answer is empty if the input ends first. */
async function ask(question: string): Promise<string> {
  process.stdout.write(question);
  const lines = createInterface({ input: process.stdin });
  for await (const line of lines) return line.trim();
  return '';
}

try {
  const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean', default: false } } });
  const root = resolve(import.meta.dirname, '../..');
  const problems = findReleaseProblems(root);
  if (problems.length > 0) {
    throw new Error(`Nothing was published.\n  ${problems.join('\n  ')}`);
  }

  const { name, version, args } = planRelease(root);
  if (values['dry-run']) {
    process.stdout.write(`Ready to publish ${name} ${version}. This was a dry run.\n`);
    args.push('--dry-run');
  } else {
    const answer = await ask(
      `This publishes ${name} ${version} to npm for everyone. A version cannot be replaced later.\nType ${version} to continue: `,
    );
    if (answer !== version) throw new Error('\nNothing was published.');
  }
  // npm uses this terminal, so it can ask for a sign-in code.
  process.exitCode = spawnSync('npm', args, { stdio: 'inherit' }).status ?? 1;
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
