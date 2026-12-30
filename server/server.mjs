import { Buffer } from 'node:buffer';
import { createHash, timingSafeEqual } from 'node:crypto';
import { copyFileSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

const MAX_BODY_BYTES = 50 * 1024 * 1024;
const PORT = 8080;
const CONNECT_PAGE = readFileSync(join(import.meta.dirname, 'connect.html'));

const hash = (text) => createHash('sha256').update(text).digest();

const readBody = async (request) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      return undefined;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
};

const isJson = (text) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/** Stores one JSON document. A client can only replace the revision it has seen. */
export const createSyncServer = ({ token, dataFolder }) => {
  const dataFile = join(dataFolder, 'data.json');
  const expectedAuthorization = hash(`Bearer ${token}`);

  const readData = () => (existsSync(dataFile) ? readFileSync(dataFile, 'utf8') : undefined);
  const getRevision = (data) => (data === undefined ? 'none' : hash(data).toString('hex'));

  const replaceData = (data) => {
    if (existsSync(dataFile)) {
      copyFileSync(dataFile, join(dataFolder, 'previous.json'));
    }
    // Renaming is atomic, so a crash never leaves a half-written file.
    const temporaryFile = `${dataFile}.tmp`;
    writeFileSync(temporaryFile, data, { flush: true });
    renameSync(temporaryFile, dataFile);
  };

  const handle = async (request, response) => {
    const send = (status, body, headers) =>
      response.writeHead(status, { 'Cache-Control': 'no-store', ...headers }).end(body);

    // Served without a token: browsers never send the part of the link after the #.
    if (request.method === 'GET' && request.url === '/') {
      return send(200, CONNECT_PAGE, {
        'Content-Type': 'text/html; charset=utf-8',
        'Referrer-Policy': 'no-referrer',
      });
    }
    if (!timingSafeEqual(hash(request.headers.authorization ?? ''), expectedAuthorization)) {
      return send(401);
    }
    if (request.url !== '/data') {
      return send(404);
    }
    if (request.method === 'GET') {
      const data = readData();
      return send(data === undefined ? 204 : 200, data, {
        'Content-Type': 'application/json',
        'X-Revision': getRevision(data),
      });
    }
    if (request.method !== 'PUT') {
      return send(405);
    }
    const body = await readBody(request);
    if (body === undefined) {
      return send(413, undefined, { Connection: 'close' });
    }
    if (!isJson(body)) {
      return send(400);
    }
    // No await from here on, so two uploads cannot both pass the check.
    if (request.headers['x-revision'] !== getRevision(readData())) {
      return send(409);
    }
    replaceData(body);
    return send(204);
  };

  return createServer((request, response) => {
    handle(request, response).catch((error) => {
      console.error(error);
      if (response.headersSent) {
        response.destroy();
      } else {
        response.writeHead(500).end();
      }
    });
  });
};

if (import.meta.main) {
  const token = process.env.SYNC_TOKEN;
  if (!token) {
    console.error('SYNC_TOKEN is not set.');
    process.exit(1);
  }
  createSyncServer({ token, dataFolder: '/data' }).listen(PORT, () =>
    console.log(`Listening on port ${PORT}`),
  );
}
