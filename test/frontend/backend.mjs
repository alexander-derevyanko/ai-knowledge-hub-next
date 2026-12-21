import { pathToFileURL } from 'node:url';

import { validateIsolation } from '../../backend/test/real/validate-isolation.mjs';

await validateIsolation();
const { NestFactory } = await import('../../backend/node_modules/@nestjs/core/index.js');
const { AppModule } = await import(
  pathToFileURL(`${process.env.AKH_COMPILED_BACKEND}/app.module.js`)
);
const { configureApp } = await import(
  pathToFileURL(`${process.env.AKH_COMPILED_BACKEND}/configure-app.js`)
);
const app = await NestFactory.create(AppModule);
configureApp(app);
await app.listen(0, '127.0.0.1');
process.send({ port: app.getHttpServer().address().port });
