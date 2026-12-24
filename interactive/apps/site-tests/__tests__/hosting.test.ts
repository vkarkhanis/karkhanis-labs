import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanUrl, createHostingServer, listPublishedFiles, resolvePath } from '../src/hosting';

const HOSTING = {
  public: '.',
  cleanUrls: true,
  ignore: ['firebase.json', '**/.*', '**/.*/**', '**/node_modules/**', 'interactive/**'],
};

let root: string;

function write(path: string, content = path) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'site-tests-'));
  write('firebase.json', JSON.stringify({ hosting: HOSTING }));
  for (const file of ['index.html', '404.html', 'guide/index.html', 'guide/faq.html', 'a.bin']) {
    write(file);
  }
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

describe('listPublishedFiles', () => {
  it('leaves out everything on the firebase.json ignore list', () => {
    write('.env');
    write('guide/.DS_Store');
    write('.github/CONTRIBUTING.md');
    write('guide/node_modules/x/index.js');
    write('interactive/package.json');

    expect(listPublishedFiles(root)).toEqual([
      '404.html',
      'a.bin',
      'guide/faq.html',
      'guide/index.html',
      'index.html',
    ]);
  });

  it.each([{ public: 'dist' }, { cleanUrls: false }])(
    'stops when firebase.json changes to a setup it does not copy: %o',
    (change) => {
      write('firebase.json', JSON.stringify({ hosting: { ...HOSTING, ...change } }));
      expect(() => listPublishedFiles(root)).toThrow('update src/hosting.ts');
    },
  );
});

describe('cleanUrl', () => {
  it.each([
    ['index.html', '/'],
    ['404.html', '/404'],
    ['guide/index.html', '/guide'],
    ['guide/faq.html', '/guide/faq'],
    ['guide/reindex.html', '/guide/reindex'],
  ])('%s is served at %s', (file, url) => expect(cleanUrl(file)).toBe(url));
});

// Expected values match what the live Firebase site returned on 2026-12-24.
describe('resolvePath', () => {
  const files = new Set(['index.html', '404.html', 'guide/index.html', 'guide/faq.html', 'a.js']);

  it.each([
    ['/', 'index.html'],
    ['/guide', 'guide/index.html'],
    ['/guide/', 'guide/index.html'],
    ['/guide/faq', 'guide/faq.html'],
    ['/a.js', 'a.js'],
  ])('serves %s from %s', (path, file) => {
    expect(resolvePath(files, path)).toEqual({ status: 200, file });
  });

  it.each([
    ['/index.html', '/'],
    ['/guide/index', '/guide'],
    ['/guide/index.html', '/guide'],
    ['/guide/faq.html', '/guide/faq'],
  ])('redirects %s to %s', (path, location) => {
    expect(resolvePath(files, path)).toEqual({ status: 301, location });
  });

  it.each(['/nope', '/nope/', '/nope.html', '/guide/faq/', '/Guide', '/firebase.json', '/../a.js'])(
    'answers %s with the 404 page',
    (path) => expect(resolvePath(files, path)).toEqual({ status: 404, file: '404.html' }),
  );
});

describe('createHostingServer', () => {
  let server: Server;
  let origin: string;

  beforeEach(async () => {
    server = createHostingServer(root);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });

  afterEach(() => new Promise((resolve) => server.close(resolve)));

  it('serves a page with its type, ignoring the query string', async () => {
    const response = await fetch(`${origin}/guide/faq?from=home`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toBe('guide/faq.html');
  });

  it('serves an unknown file type as binary', async () => {
    const response = await fetch(`${origin}/a.bin`);
    expect(response.headers.get('content-type')).toBe('application/octet-stream');
  });

  it('redirects .html addresses', async () => {
    const response = await fetch(`${origin}/guide/faq.html`, { redirect: 'manual' });
    expect(response.status).toBe(301);
    expect(response.headers.get('location')).toBe('/guide/faq');
  });

  it.each(['/nope', '/%E0%A4%A'])('serves the 404 page for %s', async (path) => {
    const response = await fetch(origin + path);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe('404.html');
  });
});
