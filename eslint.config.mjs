import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

import prettier from 'eslint-config-prettier';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  prettier,

  {
    rules: {
      curly: ['error', 'all'],
      'object-shorthand': ['error', 'always'],
      'no-else-return': 'error',
    },
  },

  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',

    // Backend is a separate TypeScript project.
    'backend/**',
  ]),
]);

export default eslintConfig;
