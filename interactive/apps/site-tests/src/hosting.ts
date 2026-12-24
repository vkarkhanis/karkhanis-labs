import { readFileSync, readdirSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { extname, join } from 'node:path';
import { minimatch } from 'minimatch';

/**
 * Serves a folder the way Firebase Hosting does, so tests need no Firebase login.
 * Supports what this site uses: the `ignore` list, clean URLs and `404.html`.
 */

const CONTENT_TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

export type Resolution = { status: 200 | 404; file: string } | { status: 301; location: string };

function readIgnoreList(root: string): string[] {
  const { hosting } = JSON.parse(readFileSync(join(root, 'firebase.json'), 'utf8'));
  if (hosting.public !== '.' || hosting.cleanUrls !== true) {
    throw new Error('firebase.json no longer publishes "." with cleanUrls: update src/hosting.ts');
  }
  return hosting.ignore;
}

/** Every file Firebase would publish, as paths relative to `root`. */
export function listPublishedFiles(root: string): string[] {
  const ignore = readIgnoreList(root);
  const isIgnored = (path: string) =>
    ignore.some((pattern) => minimatch(path, pattern, { dot: true }));

  const walk = (folder: string): string[] =>
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
      const path = folder ? `${folder}/${entry.name}` : entry.name;
      if (isIgnored(path)) return [];
      return entry.isDirectory() ? walk(path) : [path];
    });

  return walk('').sort();
}

/** The address Firebase serves an HTML file at, for example `guide/faq.html` at `/guide/faq`. */
export function cleanUrl(htmlFile: string): string {
  return `/${htmlFile.replace(/\.html$/, '').replace(/(^|\/)index$/, '')}`;
}

/**
 * Decides the response for a decoded path. Looking files up in a set, not on disk, keeps
 * addresses case-sensitive on macOS and makes unpublished files unreachable.
 */
export function resolvePath(files: ReadonlySet<string>, pathname: string): Resolution {
  const path = pathname.slice(1);
  const html = path.endsWith('.html') ? path : `${path}.html`;
  if (/(\.html|(^|\/)index)$/.test(path) && files.has(html)) {
    return { status: 301, location: cleanUrl(html) };
  }

  const candidates =
    path === '' || path.endsWith('/')
      ? [`${path}index.html`]
      : [path, `${path}.html`, `${path}/index.html`];
  const file = candidates.find((candidate) => files.has(candidate));
  return file ? { status: 200, file } : { status: 404, file: '404.html' };
}

function decodePath(url: string): string {
  const path = url.replace(/[?#].*$/, '');
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

export function createHostingServer(root: string): Server {
  const files = new Set(listPublishedFiles(root));

  return createServer((request, response) => {
    const result = resolvePath(files, decodePath(request.url ?? '/'));
    if (result.status === 301) {
      response.writeHead(301, { location: result.location }).end();
      return;
    }
    const type = CONTENT_TYPES[extname(result.file)] ?? 'application/octet-stream';
    response
      .writeHead(result.status, { 'content-type': type, 'cache-control': 'no-store' })
      .end(readFileSync(join(root, result.file)));
  });
}
