import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import prettierConfig from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      'dist/**',
      '.wrangler/**',
      '.vite/**',
      'node_modules/**',
      'src/server/db/generated/**',
      'worker-configuration.d.ts',
      'design-reference/**',
      'docs/**',
      'coverage/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/client/**/*.{ts,tsx}'],
    plugins: {
      react,
      'react-hooks': reactHooks,
    },
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true } },
      globals: globals.browser,
    },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.flat.recommended.rules,
      ...react.configs.flat['jsx-runtime'].rules,
      // TS already covers props checking.
      'react/prop-types': 'off',
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'off',
    },
  },
  {
    files: ['src/server/**/*.{ts,tsx}', 'src/server.tsx'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: [
      'vite.config.ts',
      'vitest.config.ts',
      'drizzle.config.ts',
      'vite-plugins/**/*.ts',
      'scripts/**/*.ts',
      'tests/**/*.ts',
    ],
    languageOptions: {
      globals: globals.node,
    },
  },
  prettierConfig,
  {
    // After `prettierConfig` on purpose: it turns off `curly`, which matters here, so we re-enable it.
    rules: {
      curly: ['error', 'all'],
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          // Only unused parameters may be ignored with "_" (`catch (_e)` counts as a parameter).
          args: 'all',
          argsIgnorePattern: '^_',
          caughtErrors: 'all',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      // Vite's augmentation pattern (`ImportMetaEnv extends X {}`).
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' },
      ],
    },
  },
);
