import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { SITE_ROOT } from '../e2e/pages';
import { listPublishedFiles } from '../src/hosting';

it.each(['interactive', 'utilities'])('the real firebase.json does not publish %s/', (folder) => {
  // Without this, the test would pass if the folder were renamed.
  expect(existsSync(join(SITE_ROOT, folder, 'package.json'))).toBe(true);
  expect(listPublishedFiles(SITE_ROOT).filter((file) => file.startsWith(`${folder}/`))).toEqual([]);
});
