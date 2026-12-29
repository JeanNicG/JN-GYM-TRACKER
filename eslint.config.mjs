import js from '@eslint/js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactX from 'eslint-plugin-react-x';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['.expo/', 'dist/', 'android/', 'ios/']),
  js.configs.recommended,
  {
    rules: {
      eqeqeq: 'error',
    },
  },
  {
    files: ['**/*.mjs'],
    languageOptions: { globals: { console: 'readonly', process: 'readonly' } },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommended],
    rules: {
      // Node runs the tests by stripping types, so a type imported as a value crashes at runtime.
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportSpecifier[imported.name='useEffect'], MemberExpression[property.name='useEffect']",
          message:
            'Do not use useEffect. Use an event handler, or useSyncExternalStore for subscriptions.',
        },
      ],
    },
  },
  {
    // Type-aware rules only work on files included in tsconfig.json.
    files: ['index.ts', 'src/**/*.{ts,tsx}'],
    extends: [tseslint.configs.recommendedTypeChecked, reactHooks.configs.flat.recommended],
    plugins: { 'react-x': reactX },
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'react-x/no-missing-key': 'error',
      'react-x/no-nested-component-definitions': 'error',
      // React Native crashes when `0` or `''` is rendered outside a <Text>.
      'react-x/no-leaked-conditional-rendering': 'error',
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
]);
