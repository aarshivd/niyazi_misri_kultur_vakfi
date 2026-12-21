import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import prettier from 'eslint-config-prettier'
import mantiksalYonler from './eslint/mantiksal-yonler.mjs'

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    // Mantıksal CSS kuralı: ml- mr- pl- pr- left- right- text-left/right vb. yasak (eslint/mantiksal-yonler.mjs)
    files: ['src/**/*.{ts,tsx}'],
    plugins: { niyazi: mantiksalYonler },
    rules: { 'niyazi/mantiksal-yonler': 'error' },
  },
  {
    rules: {
      '@typescript-eslint/ban-ts-comment': 'warn',
      '@typescript-eslint/no-empty-object-type': 'warn',
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          vars: 'all',
          args: 'after-used',
          ignoreRestSiblings: false,
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          destructuredArrayIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^(_|ignore)',
        },
      ],
    },
  },
  {
    ignores: [
      '.next/',
      '.next-panel-test/',
      'node_modules/',
      'design/',
      'docs/',
      'seed/',
      'i18n/',
      'assets/',
      'test-results/',
      'playwright-report/',
      'src/migrations/',
      'src/payload-types.ts',
      'src/payload-generated-schema.ts',
      'src/app/(payload)/',
    ],
  },
]

export default eslintConfig
