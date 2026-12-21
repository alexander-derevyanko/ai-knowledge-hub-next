import { createServer } from 'node:http';
import next from 'next';

let handler;
const server = createServer((req, res) => handler(req, res));
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const port = server.address().port;
const app = next({
  dev: true,
  webpack: true,
  dir: process.env.AKH_FRONTEND_DIR,
  hostname: '127.0.0.1',
  port,
});
await app.prepare();
handler = app.getRequestHandler();
process.send({ port });
