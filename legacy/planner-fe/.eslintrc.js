module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  extends: [
   /*  'eslint:recommended',
    'plugin:prettier/recommended',
    'react-app',
    'plugin:@typescript-eslint/recommended',
    'prettier', */
  ],
  overrides: [],
  parser: '@typescript-eslint/parser',
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
  },
  plugins: ['react', '@typescript-eslint', 'prettier'],
  rules: {
    /* 'prettier/prettier': ['error', { endOfLine: 'auto' }],
    '@typescript-eslint/ban-ts-comment': 0,
    '@typescript-eslint/no-explicit-any': 0,
    'react-hooks/exhaustive-deps': 0,
    'no-debugger': 0, */
  },
};
