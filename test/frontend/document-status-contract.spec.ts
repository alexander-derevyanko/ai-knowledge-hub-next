import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

import { DocumentStatus } from '../../src/shared/types/document';

test('frontend document statuses match the backend Prisma contract', () => {
  const schema = readFileSync(join(__dirname, '../../backend/prisma/enums.prisma'), 'utf8');
  const declaration = schema.match(/enum\s+DocumentStatus\s*\{([^}]*)\}/);

  expect(declaration).not.toBeNull();

  const backendStatuses = (declaration?.[1] ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('@@') && !line.startsWith('//'))
    .map((line) => line.split(/\s+/)[0]);

  expect([...Object.values(DocumentStatus)].sort()).toEqual(backendStatuses.sort());
});
