// ESLint for the frontend, the end-to-end tests and the Node scripts.
// Recommended rules for JavaScript, TypeScript, React Hooks and accessibility, plus a complexity limit.
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/',
      '**/dist/',
      '**/coverage/',
      'test-results/',
      'playwright-report/',
      'backend/',
      'docs/',
      'course/',
      'community_contributions/',
      '.claude/',
      '.venv/',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['frontend/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest'], jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts', 'frontend/vite.config.ts', 'scripts/**/*.mjs', 'eslint.config.mjs'],
    languageOptions: { globals: globals.node },
  },
  { rules: { complexity: ['error', 15] } },
  prettier,
);
