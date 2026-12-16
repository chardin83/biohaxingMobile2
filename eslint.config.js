const js = require('@eslint/js');
const comments = require('@eslint-community/eslint-plugin-eslint-comments');
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');
const importPlugin = require('eslint-plugin-import-x');
const jest = require('eslint-plugin-jest');
const hooks = require('eslint-plugin-react-hooks');
const simpleImportSort = require('eslint-plugin-simple-import-sort');
const prettierConfig = require('eslint-config-prettier');
const globals = require('globals');

module.exports = (async () => {
  const { default: react } = await import('eslint-plugin-react-x');
  const { default: jsx } = await import('eslint-plugin-react-jsx');

  return [
    { ignores: ['.expo/**', 'node_modules/**', 'android/**', 'ios/**', 'build/**', 'dist/**'] },
    js.configs.recommended,
    {
      files: ['**/*.{jsx,tsx}'],
      rules: {
        'no-restricted-syntax': [
          'warn',
          {
            selector: 'JSXAttribute[name.name=/^(style|.*Style)$/] ObjectExpression > Property > :matches(Literal.value, UnaryExpression.value[operator="-"], TemplateLiteral.value[expressions.length=0])',
            message: 'Move static style values into StyleSheet.create().',
          },
        ],
      },
    },
    {
      languageOptions: {
        globals: {
          ...globals.browser,
          ...globals.node,
          __DEV__: 'writable',
          __fbBatchedBridgeConfig: 'readonly',
          ErrorUtils: 'readonly',
        },
      },
      plugins: {
        'eslint-comments': comments,
        'react-x': react,
        'react-jsx': jsx,
        'react-hooks': hooks,
        jest,
      },
      rules: {
        'no-constant-condition': 'off',
        'no-empty': 'off',
        'no-cond-assign': 'warn',
        'no-control-regex': 'warn',
        'no-debugger': 'warn',
        'no-ex-assign': 'warn',
        'no-extra-boolean-cast': 'warn',
        'no-fallthrough': 'warn',
        'no-func-assign': 'warn',
        'no-invalid-regexp': 'warn',
        'no-obj-calls': 'warn',
        'no-regex-spaces': 'warn',
        'no-sparse-arrays': 'warn',
        'no-useless-escape': 'warn',
        'use-isnan': 'warn',
        'valid-typeof': 'warn',
        'dot-notation': 'warn',
        'eqeqeq': ['warn', 'allow-null'],
        'no-alert': 'warn',
        'no-caller': 'warn',
        'no-eval': 'error',
        'no-implied-eval': 'warn',
        'no-new-func': 'error',
        'no-octal-escape': 'warn',
        'no-proto': 'warn',
        'no-return-assign': 'warn',
        'no-script-url': 'warn',
        'no-self-compare': 'warn',
        'no-sequences': 'warn',
        'no-void': 'warn',
        'radix': 'warn',
        'yoda': 'warn',
        'no-shadow-restricted-names': ['warn', { reportGlobalThis: false }],
        'no-undef-init': 'warn',
        'no-bitwise': 'warn',
        'eslint-comments/no-aggregating-enable': 'warn',
        'eslint-comments/no-unlimited-disable': 'warn',
        'eslint-comments/no-unused-disable': 'warn',
        'eslint-comments/no-unused-enable': 'warn',
        'react-jsx/no-comment-textnodes': 'error',
        'react-x/no-set-state-in-component-did-mount': 'warn',
        'react-x/no-set-state-in-component-did-update': 'warn',
        'react-x/no-nested-component-definitions': 'warn',
        'react-hooks/rules-of-hooks': 'error',
        'react-hooks/exhaustive-deps': 'error',
        'jest/no-disabled-tests': 'warn',
        'jest/no-focused-tests': 'warn',
        'jest/no-identical-title': 'warn',
        'jest/valid-expect': 'warn',
      },
    },
    {
      files: ['eslint.config.js', 'metro.config.js', 'scripts/**/*.js', 'plugins/**/*.js'],
      languageOptions: {
        parser: require('espree'),
        ecmaVersion: 2022,
        sourceType: 'commonjs',
      },
    },
    {
      files: ['**/*.ts', '**/*.tsx'],
      languageOptions: {
        parser: tsParser,
        parserOptions: {
          ecmaVersion: 2020,
          sourceType: 'module',
        },
      },
      plugins: {
        '@typescript-eslint': tsPlugin,
        'import-x': importPlugin,
        'simple-import-sort': simpleImportSort,
      },
      settings: {
        'import-x/resolver': {
          typescript: { project: './tsconfig.json' },
        },
      },
      rules: {
        'no-unused-vars': 'off',
        'no-undef': 'off',
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' }],
        '@typescript-eslint/no-shadow': 'warn',
        'import-x/first': 'error',
        'import-x/newline-after-import': 'error',
        'import-x/no-duplicates': 'error',
        'simple-import-sort/imports': 'error',
        'simple-import-sort/exports': 'error',
      },
    },
    {
      files: ['**/__{tests,mocks}__/**/*.{js,ts,tsx}', '**/*.{test,spec}.{js,ts,tsx}', '__integration__/**/*.{ts,tsx}', 'jestSetup.ts'],
      languageOptions: { globals: globals.jest },
    },
    prettierConfig,
  ];
})();
