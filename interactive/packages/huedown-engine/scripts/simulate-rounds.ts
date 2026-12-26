/**
 * Plays many rounds between computer players and reports on them.
 *
 * Usage, from `interactive/`:
 *   pnpm --filter @ki/huedown-engine simulate:rounds [game] [players] [rounds] [seed]
 */
import { formatReport, simulateRounds } from '../src/simulateRounds';

const [game = 'classic', players = '4', rounds = '1000', seed = '1'] = process.argv.slice(2);
const options = {
  game,
  players: Number(players),
  rounds: Number(rounds),
  seed: Number(seed),
};

try {
  const report = simulateRounds(options);
  console.log(formatReport(options, report));
  if (report.stuckSeeds.length > 0) process.exitCode = 1;
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
